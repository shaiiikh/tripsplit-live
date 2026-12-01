// The host's two AI features: "Plan our trip" and "Nudge". One pipeline for both:
// 1. Gate: room open, AI on, budget left, no cooldown, one request at a time per room.
//    The budget is claimed with a compare-and-set update, so two host tabs cannot both
//    spend the last call; every billed model call (including a repair) counts.
// 2. Minimal context with a token budget (SPEC 5.3), sent inside a <trip_data> block.
// 3. Model call through lib/ai/client.ts; output parsed with zod and checked with rules the
//    JSON cannot express. On failure, one repair call (if time is left) that names the rule
//    broken, never the model's text.
// 4. Output guard: local rules, then the guard model on the generated text, same trace.
// 5. A friendly fallback if anything fails. Engineer view sees the real outcome of every
//    call (ok, repaired, blocked output, fallback).
import "server-only";
import { randomUUID } from "node:crypto";
import { adminClient } from "@/lib/supabase/admin";
import { log } from "@/lib/log/logger";
import { roomMoney } from "@/lib/money/split";
import { checkLocally } from "@/lib/guard/local-rules";
import { publicStateSchema } from "@/features/room/schemas";
import { chatJson, setCallOutcome, type ChatMessage } from "./client";
import { PLAN_PROMPT_VERSION, planJsonSchema, planMessages, planOutputSchema, planProblem, type PlanContext, type PlanOutput } from "@/prompts/plan.v1";
import { NUDGE_PROMPT_VERSION, nudgeJsonSchema, nudgeMessages, nudgeOutputSchema, nudgeProblem, type NudgeContext, type NudgeOutput } from "@/prompts/nudge.v1";
import { OUTPUT_GUARD_PROMPT_VERSION, outputGuardJsonSchema, outputGuardMessages, outputGuardSchema } from "@/prompts/output-guard.v1";

export type Feature = "plan" | "nudge";
export type GenerateResult =
  | { ok: true; feature: Feature; output: PlanOutput | NudgeOutput }
  | { ok: false; reason: "ai_off" | "budget" | "cooldown" | "busy" | "closed" | "no_friends" | "nobody_owes" | "unknown_room" | "fallback"; message: string };

const COOLDOWN_SECONDS = 30;
const TIMEOUT_MS = 20_000;
const DEADLINE_MS = 45_000;
const MIN_TIME_FOR_A_CALL_MS = 3_000;
const MAX_CONTEXT_TOKENS = 1500;
const MAX_NAMES = 30;

/** Conservative token estimate: about 3.5 characters per token. */
const estimateTokens = (messages: ChatMessage[]) => Math.ceil(messages.reduce((n, m) => n + m.content.length, 0) / 3.5);

type Built = { context: PlanContext | NudgeContext; otherNames: string[] };

async function buildContext(roomId: string, feature: Feature): Promise<Built | GenerateResult> {
  const db = adminClient();
  const [state, clean] = await Promise.all([
    db.rpc("room_public_state", { p_room_id: roomId }),
    db.from("friends").select("first_name").eq("room_id", roomId).eq("status", "approved").eq("guard_label", "clean"),
  ]);
  if (state.error) throw state.error;
  if (clean.error) throw clean.error;
  if (state.data === null) return { ok: false, reason: "unknown_room", message: "Unknown room." };
  const s = publicStateSchema.parse(state.data);
  if (s.status !== "open") return { ok: false, reason: "closed", message: "The room is closed." };
  const money = roomMoney({ transportPkr: s.transport_pkr, hotelPkr: s.hotel_pkr, foodPkr: s.food_pkr }, s.months, s.friends.map((f) => f.paid_pkr));
  if (s.friends.length === 0) return { ok: false, reason: "no_friends", message: "Approve at least one friend first." };
  const everyone = s.friends.map((f) => f.first_name);

  if (feature === "plan") {
    return { context: { destination: s.destination, days: s.days, per_person_budget_pkr: money.friends[0].sharePkr, friends: s.friends.length }, otherNames: everyone };
  }

  // Only names the guard marked clean; anyone approved by hand while unchecked is counted, never named.
  const cleanNames = new Set(clean.data.map((f) => f.first_name));
  const owing = s.friends.filter((_, i) => money.friends[i].owedPkr > 0);
  if (owing.length === 0) return { ok: false, reason: "nobody_owes", message: "Everyone has paid. Nothing to nudge." };
  let names = [...new Set(owing.filter((f) => cleanNames.has(f.first_name)).map((f) => f.first_name))].slice(0, MAX_NAMES);
  let more = owing.length - names.length;
  // Truncation rule: drop names from the end (they become "more") until the context fits the token budget.
  const ctx = (): NudgeContext => ({ destination: s.destination, still_owe: owing.length, names, more });
  while (names.length > 0 && estimateTokens(nudgeMessages(ctx())) > MAX_CONTEXT_TOKENS) {
    names = names.slice(0, -1);
    more += 1;
  }
  return { context: ctx(), otherNames: everyone };
}

function textOf(feature: Feature, output: PlanOutput | NudgeOutput) {
  if (feature === "plan") return (output as PlanOutput).days.map((d) => `${d.title}. ${d.plan}`).join(" ");
  const n = output as NudgeOutput;
  return `${n.roman_urdu} ${n.english}`;
}

/** Charges `count` calls against the room budget only if the count has not changed since it was read (compare-and-set). */
async function chargeBudget(roomId: string, usedBefore: number, count: number, startCooldown: boolean) {
  const { data } = await adminClient()
    .from("rooms")
    .update({
      ai_calls_used: usedBefore + count,
      ...(startCooldown ? { ai_cooldown_until: new Date(Date.now() + COOLDOWN_SECONDS * 1000).toISOString() } : {}),
    })
    .eq("id", roomId)
    .eq("ai_calls_used", usedBefore)
    .select("ai_calls_used");
  return (data?.length ?? 0) > 0;
}

export async function outputIsSafe(text: string, roomId: string | null, requestId: string, traceId: string, deadline: number): Promise<boolean> {
  const local = checkLocally(text);
  if (local && local.label !== "injection") return false;
  const verdict = await chatJson({
    feature: "guard", role: "guard", roomId, requestId, traceId,
    promptVersion: OUTPUT_GUARD_PROMPT_VERSION, messages: outputGuardMessages(text),
    schema: outputGuardSchema, jsonSchema: outputGuardJsonSchema, schemaName: "output_guard",
    maxTokens: 30, timeoutMs: 6000, deadline,
    storedContext: [{ checked: "generated output", characters: text.length }],
  });
  return verdict.ok && verdict.data.label === "clean";
}

export async function generate(feature: Feature, roomId: string, idempotencyKey: string, requestId: string): Promise<GenerateResult> {
  const db = adminClient();
  const { data: room, error: roomError } = await db.from("rooms").select("ai_enabled, ai_budget, ai_calls_used, ai_cooldown_until").eq("id", roomId).maybeSingle();
  if (roomError) throw roomError;
  if (!room) return { ok: false, reason: "unknown_room", message: "Unknown room." };

  // A repeated request (same key) gets the first request's result.
  const existing = await db.from("ai_results").select("status, output").eq("room_id", roomId).eq("idempotency_key", idempotencyKey).maybeSingle();
  if (existing.data?.status === "done" && existing.data.output) return { ok: true, feature, output: existing.data.output as PlanOutput | NudgeOutput };
  if (existing.data?.status === "running") return { ok: false, reason: "busy", message: "Already working on it." };

  if (!room.ai_enabled) return { ok: false, reason: "ai_off", message: "AI is resting. Turn it on to use this." };
  if (room.ai_calls_used >= room.ai_budget) return { ok: false, reason: "budget", message: "The AI budget for this room is used up." };
  if (room.ai_cooldown_until && new Date(room.ai_cooldown_until).getTime() > Date.now()) {
    const seconds = Math.ceil((new Date(room.ai_cooldown_until).getTime() - Date.now()) / 1000);
    return { ok: false, reason: "cooldown", message: `Give the AI ${seconds} seconds to rest.` };
  }

  const built = await buildContext(roomId, feature);
  if ("ok" in built) return built;

  // Claim the room's single running slot (a unique index allows one at a time). Stale claims older than a minute are released first.
  await db.from("ai_results").update({ status: "failed", finished_at: new Date().toISOString() }).eq("room_id", roomId).eq("status", "running").lt("created_at", new Date(Date.now() - 60_000).toISOString());
  const traceId = randomUUID();
  const claim = await db.from("ai_results").insert({ room_id: roomId, feature, idempotency_key: idempotencyKey, trace_id: traceId }).select("id").single();
  if (claim.error) return { ok: false, reason: "busy", message: "Already working on it." };
  if (!(await chargeBudget(roomId, room.ai_calls_used, 1, true))) {
    await db.from("ai_results").update({ status: "failed", finished_at: new Date().toISOString() }).eq("id", claim.data.id);
    return { ok: false, reason: "busy", message: "Another request just used the AI. Try again in a moment." };
  }
  let charged = 1;

  const deadline = Date.now() + DEADLINE_MS;
  let messages: ChatMessage[] = feature === "plan" ? planMessages(built.context as PlanContext) : nudgeMessages(built.context as NudgeContext);
  let output: PlanOutput | NudgeOutput | null = null;

  for (let attempt = 1; attempt <= 2 && !output && deadline - Date.now() > MIN_TIME_FOR_A_CALL_MS; attempt++) {
    if (attempt > 1) charged += (await chargeBudget(roomId, room.ai_calls_used + charged, 1, false)) ? 1 : 0;
    const result =
      feature === "plan"
        ? await chatJson({
            feature, role: "generate", roomId, requestId, traceId, attempt,
            promptVersion: PLAN_PROMPT_VERSION, messages, schema: planOutputSchema, jsonSchema: planJsonSchema, schemaName: "plan",
            maxTokens: 3000, timeoutMs: TIMEOUT_MS, deadline, storedContext: messages,
          })
        : await chatJson({
            feature, role: "generate", roomId, requestId, traceId, attempt,
            promptVersion: NUDGE_PROMPT_VERSION, messages, schema: nudgeOutputSchema, jsonSchema: nudgeJsonSchema, schemaName: "nudge",
            maxTokens: 2000, timeoutMs: TIMEOUT_MS, deadline, storedContext: messages,
          });

    if (!result.ok && result.reason !== "invalid") break; // provider down or timed out: go straight to the fallback

    let problem: string | null = result.ok ? null : "The reply was not valid JSON for the schema.";
    if (result.ok) {
      const data = result.data as PlanOutput | NudgeOutput;
      problem =
        feature === "plan"
          ? planProblem(data as PlanOutput, built.context as PlanContext)
          : nudgeProblem(data as NudgeOutput, built.context as NudgeContext, built.otherNames);
      if (!problem && !(await outputIsSafe(textOf(feature, data), roomId, requestId, traceId, deadline))) problem = "The output guard rejected the text.";
      if (problem) {
        await setCallOutcome(result.callId, "blocked_output");
      } else {
        output = data;
        if (attempt > 1) await setCallOutcome(result.callId, "repaired");
      }
    }

    if (!output && problem) {
      log("warn", "ai.output_rejected", { requestId, traceId, feature, attempt, problem });
      // Repair: name the broken rule, never echo the model's own text (it may hold invented names).
      messages = [...messages, { role: "user", content: `Your last reply was rejected: ${problem} Reply again with corrected JSON only.` }];
    }
  }

  await db
    .from("ai_results")
    .update({ status: output ? "done" : "failed", output: output ?? null, finished_at: new Date().toISOString() })
    .eq("id", claim.data.id);
  log("info", "ai.generate", { requestId, traceId, feature, ok: Boolean(output), calls: charged });

  if (!output) return { ok: false, reason: "fallback", message: feature === "plan" ? "Couldn't plan this right now. Try again in a minute." : "Couldn't write a nudge right now. Try again in a minute." };
  return { ok: true, feature, output };
}
