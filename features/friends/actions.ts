"use server";
// Phone actions: join a trip and mark a payment. Each one validates with zod on the
// server, checks the room and the rate limits, and only then touches the database. The
// phone's identity comes from its own Supabase session, never from the request. Blocked
// attempts are recorded as events (redacted) for Engineer view.
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { log, newRequestId } from "@/lib/log/logger";
import { joinSchema, paySchema } from "./schemas";
import { checkLocally } from "@/lib/guard/local-rules";
import { guardName } from "@/lib/ai/guard";
import { roomByCode } from "./phone-state";
import type { Database } from "@/lib/supabase/database.types";

type Reason = Database["public"]["Enums"]["event_reason"];
/** retry: true means the failure is temporary (keep the payment in the outbox and try again). */
export type PhoneResult =
  | { ok: true }
  | { ok: false; error: string; field?: string; state?: "closed" | "full" | "removed" | "not_found"; retry?: boolean };

const JOINS_PER_ROOM_PER_MINUTE = 60;
const PAYMENTS_PER_DEVICE_PER_MINUTE = 10;
const BLOCKED_EVENTS_PER_ROOM_PER_MINUTE = 40;
// Guard limits (SPEC 5.2): 3 name attempts per phone per 10 minutes, 120 guard calls per
// room per 3 hours. Hitting one rejects the name; it never skips the guard.
const NAME_ATTEMPTS_PER_DEVICE = 3;
const GUARD_CALLS_PER_ROOM = 120;

const blockedMessage = {
  injection: "That name can't be used. Please enter just your first name.",
  profanity: "Let's keep it friendly. Please enter your first name.",
  personal_data: "Use your first name only, no numbers or emails.",
} as const;

async function allowedInWindow(bucket: string, windowSeconds: number, limit: number) {
  const { data, error } = await adminClient().rpc("hit_rate_limit", { p_bucket: bucket, p_window_seconds: windowSeconds, p_limit: limit });
  return !error && data === true;
}

// Records a blocked attempt for Engineer view. A flood of junk requests is capped per room,
// so it cannot turn into a flood of projector updates.
async function recordBlocked(roomId: string | null, requestId: string, reason: Reason, shownAs?: string) {
  if (roomId && !(await allowed(`events:${roomId}`, BLOCKED_EVENTS_PER_ROOM_PER_MINUTE))) return;
  await adminClient().from("events").insert({ room_id: roomId, request_id: requestId, kind: "blocked", reason, shown_as: shownAs ?? null });
}

async function allowed(bucket: string, perMinute: number) {
  const { data, error } = await adminClient().rpc("hit_rate_limit", { p_bucket: bucket, p_window_seconds: 60, p_limit: perMinute });
  return !error && data === true;
}

function firstIssue(error: z.ZodError) {
  const issue = error.issues[0];
  return { field: String(issue?.path[0] ?? "form"), message: issue?.message ?? "Check the form." };
}

function roomIsOpen(room: { status: string; expires_at: string }) {
  return room.status === "open" && new Date(room.expires_at).getTime() > Date.now();
}

/** Joins the trip. Validation, room checks and the room rate limit all run before an anonymous session is created. */
export async function joinRoom(_prev: PhoneResult | null, form: FormData): Promise<PhoneResult> {
  const requestId = newRequestId();
  const parsed = joinSchema.safeParse({
    code: String(form.get("code") ?? ""),
    firstName: String(form.get("firstName") ?? ""),
    emoji: String(form.get("emoji") ?? ""),
  });
  if (!parsed.success) {
    const { field, message } = firstIssue(parsed.error);
    log("info", "phone.join", { requestId, ok: false, reason: "invalid_input", field });
    const raw = String(form.get("firstName") ?? "");
    const code = String(form.get("code") ?? "");
    if (/[<>{}]/.test(raw) && /^\d{4}$/.test(code)) {
      const room = await roomByCode(code).catch(() => null);
      if (room) await recordBlocked(room.id, requestId, "injection", raw.slice(0, 40));
    }
    return { ok: false, error: message, field };
  }
  const { code, firstName, emoji } = parsed.data;

  try {
    const room = await roomByCode(code);
    if (!room) return { ok: false, error: "No trip uses that code. Check the code on the screen.", field: "code", state: "not_found" };
    if (!roomIsOpen(room)) {
      await recordBlocked(room.id, requestId, "room_closed");
      return { ok: false, error: "This trip is closed. You can still see the totals.", state: "closed" };
    }
    if (!(await allowed(`join:${room.id}`, JOINS_PER_ROOM_PER_MINUTE))) {
      await recordBlocked(room.id, requestId, "rate_limit");
      return { ok: false, error: "Lots of people are joining right now. Try again in a moment." };
    }

    // Free local rules first, before any session or AI call.
    const local = checkLocally(firstName);
    if (local) {
      await recordBlocked(room.id, requestId, local.label, local.shownAs);
      log("info", "phone.join", { requestId, ok: false, reason: local.label, source: "local" });
      return { ok: false, error: blockedMessage[local.label], field: "firstName" };
    }

    // Check the 60-friend limit before creating a session, so a full room costs no sign-in.
    const { count } = await adminClient()
      .from("friends")
      .select("id", { count: "exact", head: true })
      .eq("room_id", room.id)
      .neq("status", "hidden");
    if ((count ?? 0) >= 60) {
      await recordBlocked(room.id, requestId, "room_full");
      return { ok: false, error: "This trip is full (60 friends).", state: "full" };
    }

    const supabase = await createClient();
    let userId = (await supabase.auth.getClaims()).data?.claims?.sub as string | undefined;
    if (!userId) {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error || !data.user) throw error ?? new Error("anonymous sign-in returned no user");
      userId = data.user.id;
    }

    const existing = await adminClient()
      .from("friends")
      .select("first_name, status")
      .eq("room_id", room.id)
      .eq("user_id", userId)
      .maybeSingle();
    if (existing.data) {
      if (existing.data.status === "hidden") return { ok: false, error: "The host removed you from this trip.", state: "removed" };
      if (existing.data.first_name === firstName) return { ok: true }; // the same person coming back
      await recordBlocked(room.id, requestId, "duplicate_device");
      return { ok: false, error: `This phone already joined as ${existing.data.first_name}.` };
    }

    if (
      !(await allowedInWindow(`name:${userId}`, 600, NAME_ATTEMPTS_PER_DEVICE)) ||
      !(await allowedInWindow(`guard:${room.id}`, 3 * 60 * 60, GUARD_CALLS_PER_ROOM))
    ) {
      await recordBlocked(room.id, requestId, "rate_limit");
      return { ok: false, error: "Too many tries for now. Wait a few minutes, or ask the host." };
    }

    // The AI guard labels the name. If AI is off or unavailable, the name is "unchecked" and waits for the host.
    const verdict = await guardName(firstName, { roomId: room.id, requestId, aiEnabled: room.ai_enabled });
    if (verdict.label !== "clean" && verdict.label !== "unchecked") {
      await recordBlocked(room.id, requestId, verdict.label, verdict.shownAs);
      log("info", "phone.join", { requestId, ok: false, reason: verdict.label, source: verdict.source });
      return { ok: false, error: blockedMessage[verdict.label], field: "firstName" };
    }

    const { error } = await adminClient().from("friends").insert({
      room_id: room.id,
      user_id: userId,
      first_name: firstName,
      emoji,
      guard_label: verdict.label,
    });
    if (error?.message.includes("room_full")) {
      await recordBlocked(room.id, requestId, "room_full");
      return { ok: false, error: "This trip is full (60 friends).", state: "full" };
    }
    if (error?.message.includes("room_closed")) {
      await recordBlocked(room.id, requestId, "room_closed");
      return { ok: false, error: "This trip is closed.", state: "closed" };
    }
    if (error?.code === "23514" && error.message.includes("no_personal_data")) {
      await recordBlocked(room.id, requestId, "personal_data", "[personal data]");
      return { ok: false, error: "Use your first name only, no numbers or emails.", field: "firstName" };
    }
    if (error?.code === "23514") {
      await recordBlocked(room.id, requestId, "invalid_input");
      return { ok: false, error: "That name is too long. Try a shorter one.", field: "firstName" };
    }
    if (error) throw error;
    log("info", "phone.join", { requestId, ok: true });
    return { ok: true };
  } catch (error) {
    log("error", "phone.join", { requestId, ok: false, message: (error as Error).message });
    return { ok: false, error: `Couldn't join right now. Try again (ref ${requestId.slice(0, 8)}).` };
  }
}

export type PayInput = { code: string; amount: string; method: string; idempotencyKey: string };

/** Records a payment exactly once: the key is shared by every tab, and the database also merges the same amount and method within 10 seconds. */
export async function markPaid(input: PayInput): Promise<PhoneResult> {
  const requestId = newRequestId();
  const parsed = paySchema.safeParse(input);

  try {
    if (!parsed.success) {
      const { field, message } = firstIssue(parsed.error);
      const room = /^\d{4}$/.test(String(input.code)) ? await roomByCode(String(input.code)) : null;
      const tooBig = parsed.error.issues.some((i) => i.code === "custom" && (i.params as { error?: string } | undefined)?.error === "too_large");
      await recordBlocked(room?.id ?? null, requestId, tooBig ? "oversized_amount" : "invalid_input", tooBig ? "[amount over Rs 100,000]" : undefined);
      return { ok: false, error: message, field };
    }
    const { code, amount, method, idempotencyKey } = parsed.data;
    const room = await roomByCode(code);
    if (!room) return { ok: false, error: "This trip no longer exists.", state: "not_found" };

    const supabase = await createClient();
    const userId = (await supabase.auth.getClaims()).data?.claims?.sub as string | undefined;
    const own = userId ? await supabase.from("friends").select("id, status").eq("room_id", room.id).maybeSingle() : null;
    if (!userId || !own?.data) return { ok: false, error: "Join the trip first." };
    if (own.data.status === "hidden") return { ok: false, error: "The host removed you from this trip.", state: "removed" };

    if (!(await allowed(`pay:${userId}`, PAYMENTS_PER_DEVICE_PER_MINUTE))) {
      await recordBlocked(room.id, requestId, "rate_limit");
      return { ok: false, error: "That's a lot of payments in a minute. We'll try again shortly.", retry: true };
    }

    const { error } = await adminClient().rpc("record_payment", {
      p_room_id: room.id,
      p_friend_id: own.data.id,
      p_user_id: userId,
      p_amount_pkr: amount,
      p_method: method,
      p_idempotency_key: idempotencyKey,
    });
    if (error?.message.includes("room_closed")) {
      await recordBlocked(room.id, requestId, "room_closed");
      return { ok: false, error: "This trip is closed. Your payment was not recorded.", state: "closed" };
    }
    if (error?.message.includes("friend_hidden")) return { ok: false, error: "The host removed you from this trip.", state: "removed" };
    if (error?.message.includes("idempotency_mismatch")) return { ok: false, error: "That payment changed while sending. Please enter it again." };
    if (error) throw error;
    log("info", "phone.pay", { requestId, ok: true });
    return { ok: true };
  } catch (error) {
    log("error", "phone.pay", { requestId, ok: false, message: (error as Error).message });
    return { ok: false, error: `Couldn't save the payment yet. We'll keep trying (ref ${requestId.slice(0, 8)}).`, retry: true };
  }
}
