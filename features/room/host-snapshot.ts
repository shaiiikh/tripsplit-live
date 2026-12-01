// Builds everything the projector shows for the host's current room: the public state,
// the waiting names, the money computed from it, and positive fun facts. Called only
// after a host check.
import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { roomMoney } from "@/lib/money/split";
import { planOutputSchema, type PlanOutput } from "@/prompts/plan.v1";
import { nudgeOutputSchema, type NudgeOutput } from "@/prompts/nudge.v1";
import { pendingFriendsSchema, publicStateSchema, type PendingFriend, type PublicState } from "./schemas";

// Positive facts only. Never "who owes the most": that would shame students in front of
// their class (Prompt 12).
export type FunFacts = { fastestToJoin: string | null; firstToPay: string | null; mostGenerous: string | null };

// Engineer view data (SPEC 6): recent AI calls and blocked attempts with their request
// ids, the AI budget, and the exact context of the last generator call. Guard calls never
// carry the name itself (only its length), and blocked text is already redacted.
export type EngineerCall = {
  id: number;
  createdAt: string;
  requestId: string;
  feature: string;
  provider: string;
  model: string;
  promptVersion: string;
  inputTokens: number | null;
  outputTokens: number | null;
  latencyMs: number;
  schemaValid: boolean;
  outcome: string;
};
export type EngineerEvent = { id: number; createdAt: string; requestId: string; reason: string | null; label: string | null; shownAs: string | null };
export type Engineer = {
  aiEnabled: boolean;
  budget: number;
  used: number;
  cooldownUntil: string | null;
  calls: EngineerCall[];
  blocked: EngineerEvent[];
  lastContext: unknown;
};

export type AiOutputs = { plan: PlanOutput | null; nudge: NudgeOutput | null };

export type HostSnapshot = {
  roomId: string;
  realtimeTopic: string;
  state: PublicState;
  pending: PendingFriend[];
  money: ReturnType<typeof roomMoney>;
  facts: FunFacts;
  engineer: Engineer;
  ai: AiOutputs;
};

export async function currentRoomId(): Promise<string | null> {
  const { data, error } = await adminClient()
    .from("rooms")
    .select("id")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

async function firstToPay(roomId: string): Promise<string | null> {
  const { data, error } = await adminClient()
    .from("payments")
    .select("created_at, friends!inner(first_name, status)")
    .eq("room_id", roomId)
    .eq("friends.status", "approved")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.friends.first_name ?? null;
}

function mostGenerous(state: PublicState): string | null {
  let best: PublicState["friends"][number] | null = null;
  for (const f of state.friends) if (f.paid_pkr > 0 && (!best || f.paid_pkr > best.paid_pkr)) best = f;
  return best?.first_name ?? null;
}

export async function hostSnapshot(roomId: string): Promise<HostSnapshot | null> {
  const db = adminClient();
  const [room, state, pending, payer, calls, blocked, lastGen, results] = await Promise.all([
    db.from("rooms").select("realtime_topic, ai_enabled, ai_budget, ai_calls_used, ai_cooldown_until").eq("id", roomId).maybeSingle(),
    db.rpc("room_public_state", { p_room_id: roomId }),
    db.rpc("room_pending_friends", { p_room_id: roomId }),
    firstToPay(roomId),
    db
      .from("ai_calls")
      .select("id, created_at, request_id, feature, provider, model, prompt_version, input_tokens, output_tokens, latency_ms, schema_valid, outcome")
      .eq("room_id", roomId)
      .order("created_at", { ascending: false })
      .limit(25),
    db
      .from("events")
      .select("id, created_at, request_id, reason, guard_label, shown_as")
      .eq("room_id", roomId)
      .eq("kind", "blocked")
      .order("created_at", { ascending: false })
      .limit(25),
    db.from("ai_calls").select("context").eq("room_id", roomId).neq("feature", "guard").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("ai_results").select("feature, output").eq("room_id", roomId).eq("status", "done").order("finished_at", { ascending: false }).limit(10),
  ]);
  if (results.error) throw results.error;
  const latest = (f: "plan" | "nudge") => results.data.find((r) => r.feature === f)?.output ?? null;
  if (calls.error) throw calls.error;
  if (blocked.error) throw blocked.error;
  if (lastGen.error) throw lastGen.error;
  if (room.error) throw room.error;
  if (state.error) throw state.error;
  if (pending.error) throw pending.error;
  if (!room.data || state.data === null) return null;

  const parsedState = publicStateSchema.parse(state.data);
  const money = roomMoney(
    { transportPkr: parsedState.transport_pkr, hotelPkr: parsedState.hotel_pkr, foodPkr: parsedState.food_pkr },
    parsedState.months,
    parsedState.friends.map((f) => f.paid_pkr),
  );

  return {
    roomId,
    realtimeTopic: room.data.realtime_topic,
    state: parsedState,
    pending: pendingFriendsSchema.parse(pending.data),
    money,
    engineer: {
      aiEnabled: room.data.ai_enabled,
      budget: room.data.ai_budget,
      used: room.data.ai_calls_used,
      cooldownUntil: room.data.ai_cooldown_until,
      calls: calls.data.map((c) => ({
        id: c.id,
        createdAt: c.created_at,
        requestId: c.request_id,
        feature: c.feature,
        provider: c.provider,
        model: c.model,
        promptVersion: c.prompt_version,
        inputTokens: c.input_tokens,
        outputTokens: c.output_tokens,
        latencyMs: c.latency_ms,
        schemaValid: c.schema_valid,
        outcome: c.outcome,
      })),
      blocked: blocked.data.map((e) => ({ id: e.id, createdAt: e.created_at, requestId: e.request_id, reason: e.reason, label: e.guard_label, shownAs: e.shown_as })),
      lastContext: lastGen.data?.context ?? null,
    },
    // Stored outputs are parsed, not cast, so an old or unexpected shape is simply not shown.
    ai: { plan: planOutputSchema.safeParse(latest("plan")).data ?? null, nudge: nudgeOutputSchema.safeParse(latest("nudge")).data ?? null },
    facts: {
      fastestToJoin: parsedState.friends[0]?.first_name ?? null,
      firstToPay: payer,
      mostGenerous: mostGenerous(parsedState),
    },
  };
}
