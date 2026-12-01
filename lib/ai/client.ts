// The one place the app calls a model. It picks a provider, applies timeouts and a single
// network retry, sends a fresh Idempotency-Key per attempt, parses the reply as JSON,
// validates it with zod, and logs every call to `ai_calls` (tokens, latency, schema valid,
// outcome, cost, the context sent). The model never gets tools; it can only return JSON.
//
// Routing (docs/DECISIONS.md):
// - Paranine first, unless it has failed twice in a row or is cooling down after a 429.
// - Generator: on a 429 or after two failures, use Gemini.
// - Guard: a Paranine 429 means "no AI for this name" (manual approval), per the owner.
// gpt-oss returns its reasoning in a separate field: it is never stored or shown.
import "server-only";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { log } from "@/lib/log/logger";
import type { Database, Json } from "@/lib/supabase/database.types";
import { estimateCostPkr, providerConfig, type Provider, type Role } from "./providers";

type Feature = Database["public"]["Enums"]["ai_feature"];
type Outcome = Database["public"]["Enums"]["ai_outcome"];
export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type AiRequest<T> = {
  feature: Feature;
  role: Role;
  roomId: string | null;
  requestId: string;
  traceId: string;
  promptVersion: string;
  messages: ChatMessage[];
  schema: z.ZodType<T>;
  jsonSchema: Record<string, unknown>;
  schemaName: string;
  maxTokens: number;
  timeoutMs: number;
  /** Absolute time (ms) after which no new attempt starts. */
  deadline: number;
  /** What `ai_calls.context` stores: exact messages for the generator, redacted for the guard. */
  storedContext: NonNullable<Json>;
  attempt?: number;
};

export type AiResult<T> =
  | { ok: true; data: T; provider: Provider; callId: number | null }
  | { ok: false; reason: "rate_limited" | "failed" | "invalid" | "timeout"; raw?: string };

type Once =
  | { kind: "ok"; text: string; inputTokens: number; outputTokens: number; providerRequestId: string | null }
  | { kind: "http"; status: number; retryAfterSeconds: number | null }
  | { kind: "network" }
  | { kind: "timeout" }
  /** Not sent at all: no time left before the deadline. Never counts as a provider failure. */
  | { kind: "skipped" };

async function callOnce(provider: Provider, req: AiRequest<unknown>): Promise<Once> {
  const config = providerConfig(provider, req.role);
  if (!config) return { kind: "http", status: 503, retryAfterSeconds: null };
  const budget = Math.min(req.timeoutMs, req.deadline - Date.now());
  if (budget <= 250) return { kind: "skipped" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), budget);
  try {
    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        ...(provider === "paranine" ? { "Idempotency-Key": randomUUID() } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        messages: req.messages,
        max_tokens: req.maxTokens,
        temperature: req.role === "guard" ? 0 : 0.4,
        // Gemini thinks for 20+ seconds by default; "low" answers in about a second (probed
        // 1 Dec 2026). Paranine refuses unknown parameters, so it is sent to Gemini only.
        ...(provider === "gemini" ? { reasoning_effort: "low" } : {}),
        response_format: { type: "json_schema", json_schema: { name: req.schemaName, strict: true, schema: req.jsonSchema } },
      }),
    });
    if (!res.ok) {
      const retryAfter = Number(res.headers.get("retry-after"));
      return { kind: "http", status: res.status, retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null };
    }
    // A malformed 200 body is an invalid answer, not a network error, so it is not retried (and billed) again.
    const body = (await res.json().catch(() => ({}))) as {
      choices?: { message?: { content?: string | null } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    return {
      kind: "ok",
      text: body.choices?.[0]?.message?.content ?? "",
      inputTokens: body.usage?.prompt_tokens ?? 0,
      outputTokens: body.usage?.completion_tokens ?? 0,
      providerRequestId: res.headers.get("x-request-id"),
    };
  } catch (error) {
    return controller.signal.aborted ? { kind: "timeout" } : (log("warn", "ai.network", { message: (error as Error).message }), { kind: "network" });
  } finally {
    clearTimeout(timer);
  }
}

/** Reads JSON from a reply, tolerating a ```json fence around it. */
function parseJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  return JSON.parse((fenced ? fenced[1] : text).trim());
}

const FAILURE_COOLDOWN_SECONDS = 60;

/** Paranine is skipped only while a cooldown runs. When it ends, one call goes through again as a probe. */
async function primaryCooling(): Promise<boolean> {
  const { data } = await adminClient().from("provider_health").select("cooldown_until").eq("provider", "paranine").maybeSingle();
  return Boolean(data?.cooldown_until && new Date(data.cooldown_until).getTime() > Date.now());
}

async function recordHealth(ok: boolean, cooldownSeconds?: number): Promise<number> {
  const db = adminClient();
  if (ok) {
    await db.from("provider_health").update({ consecutive_failures: 0, cooldown_until: null, updated_at: new Date().toISOString() }).eq("provider", "paranine");
    return 0;
  }
  // Read then write: two failures at the same moment may count as one, which only delays
  // the fallback by one call (documented in DECISIONS).
  const { data } = await db.from("provider_health").select("consecutive_failures").eq("provider", "paranine").maybeSingle();
  const failures = (data?.consecutive_failures ?? 0) + 1;
  const seconds = cooldownSeconds ?? (failures >= 2 ? FAILURE_COOLDOWN_SECONDS : 0);
  await db
    .from("provider_health")
    .update({
      consecutive_failures: failures,
      cooldown_until: seconds > 0 ? new Date(Date.now() + seconds * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("provider", "paranine");
  return failures;
}

async function logCall(req: AiRequest<unknown>, provider: Provider, model: string, once: Once, ms: number, schemaValid: boolean, outcome: Outcome) {
  const tokensIn = once.kind === "ok" ? once.inputTokens : null;
  const tokensOut = once.kind === "ok" ? once.outputTokens : null;
  const { data: row, error } = await adminClient().from("ai_calls").insert({
    room_id: req.roomId,
    request_id: req.requestId,
    trace_id: req.traceId,
    feature: req.feature,
    provider,
    model,
    prompt_version: req.promptVersion,
    attempt: req.attempt ?? 1,
    input_tokens: tokensIn,
    output_tokens: tokensOut,
    latency_ms: ms,
    schema_valid: schemaValid,
    outcome,
    cost_pkr: tokensIn !== null && tokensOut !== null ? estimateCostPkr(model, tokensIn, tokensOut) : null,
    provider_request_id: once.kind === "ok" ? once.providerRequestId : null,
    context: req.storedContext ?? [],
  }).select("id").single();
  if (error) log("error", "ai.log_failed", { requestId: req.requestId, message: error.message });
  log("info", "ai.call", { requestId: req.requestId, traceId: req.traceId, feature: req.feature, provider, model, ms, outcome, schemaValid });
  return row?.id ?? null;
}

async function attempt<T>(provider: Provider, req: AiRequest<T>): Promise<{ once: Once; result: AiResult<T> }> {
  const model = providerConfig(provider, req.role)?.model ?? "unconfigured";
  const started = Date.now();
  let once = await callOnce(provider, req as AiRequest<unknown>);
  if (once.kind === "network" && req.deadline - Date.now() > 1500) {
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 300));
    once = await callOnce(provider, req as AiRequest<unknown>);
  }
  const ms = Date.now() - started;

  if (once.kind === "skipped") return { once, result: { ok: false, reason: "timeout" } };
  if (once.kind !== "ok") {
    const outcome: Outcome = once.kind === "timeout" ? "timeout" : "error";
    await logCall(req as AiRequest<unknown>, provider, model, once, ms, false, outcome);
    const reason = once.kind === "timeout" ? "timeout" : once.kind === "http" && once.status === 429 ? "rate_limited" : "failed";
    return { once, result: { ok: false, reason } };
  }

  let parsed: unknown;
  try {
    parsed = parseJson(once.text);
  } catch {
    parsed = undefined;
  }
  const checked = req.schema.safeParse(parsed);
  const callId = await logCall(req as AiRequest<unknown>, provider, model, once, ms, checked.success, checked.success ? "ok" : "error");
  return {
    once,
    result: checked.success ? { ok: true, data: checked.data, provider, callId } : { ok: false, reason: "invalid", raw: once.text.slice(0, 2000) },
  };
}

export async function chatJson<T>(req: AiRequest<T>): Promise<AiResult<T>> {
  if (!providerConfig("paranine", req.role)) return { ok: false, reason: "failed" };
  const cooling = await primaryCooling();

  // The guard never moves to Gemini while Paranine cools down (after a 429 or two
  // failures): those names wait for the host instead (owner's answer, Prompt 1).
  if (cooling && req.role === "guard") return { ok: false, reason: "rate_limited" };

  if (!cooling) {
    const { once, result } = await attempt("paranine", req);
    if (result.ok || result.reason === "invalid") {
      await recordHealth(true);
      return result;
    }
    if (once.kind === "skipped") return result;
    const rateLimited = once.kind === "http" && once.status === 429;
    const failures = await recordHealth(false, rateLimited ? (once.retryAfterSeconds ?? 30) : undefined);
    if (req.role === "guard") return result;
    // The generator falls back straight away on a 429 or a timeout (a 20-second timeout
    // already uses half the 45-second deadline, so waiting for a second failure would leave
    // no time for Gemini), and otherwise once Paranine has failed twice in a row.
    if (!rateLimited && once.kind !== "timeout" && failures < 2) return result;
  }

  if (!providerConfig("gemini", req.role)) return { ok: false, reason: "failed" };
  const { result } = await attempt("gemini", req);
  return result;
}

/** Records what happened after the caller's own checks (repaired, blocked output or fallback), so Engineer view tells the truth. */
export async function setCallOutcome(callId: number | null, outcome: Outcome) {
  if (callId === null) return;
  await adminClient().from("ai_calls").update({ outcome }).eq("id", callId);
}
