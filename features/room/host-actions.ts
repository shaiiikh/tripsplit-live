"use server";
// Host actions: log in, set up or edit the trip, moderate names, close and reset the room.
// Every action checks the host session first, validates its input with zod, logs one
// structured line with a request id, and records host actions in the events table.
import { redirect } from "next/navigation";
import { z } from "zod";
import { log, newRequestId } from "@/lib/log/logger";
import { adminClient } from "@/lib/supabase/admin";
import { NotHostError, pinAttemptAllowed, pinMatches, requireHost, startHostSession } from "@/features/host/session";
import { tripSetupSchema } from "./schemas";
import { seedRoom } from "./seed";

export type ActionResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const uuid = z.uuid();
const PIN_FORMAT = /^\d{4,20}$/;

async function recordHostAction(roomId: string | null, requestId: string, action: string) {
  await adminClient().from("events").insert({ room_id: roomId, request_id: requestId, kind: "host", action });
}

// Runs a host action with the session check, logging and a friendly error for anything
// unexpected. Raw errors never reach the screen.
async function hostAction(name: string, run: (requestId: string) => Promise<ActionResult>): Promise<ActionResult> {
  const requestId = newRequestId();
  const started = Date.now();
  try {
    await requireHost();
    const result = await run(requestId);
    log("info", `host.${name}`, { requestId, ok: result.ok, ms: Date.now() - started });
    return result;
  } catch (error) {
    if (error instanceof NotHostError) {
      log("warn", `host.${name}`, { requestId, ok: false, reason: "not_host" });
      return { ok: false, error: "Your host session has ended. Enter the PIN again." };
    }
    log("error", `host.${name}`, { requestId, ok: false, message: (error as Error).message });
    return { ok: false, error: `Something went wrong. Try again (ref ${requestId.slice(0, 8)}).` };
  }
}

export async function logInHost(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const requestId = newRequestId();
  const pin = String(form.get("pin") ?? "").trim();
  try {
    if (!(await pinAttemptAllowed())) {
      log("warn", "host.login", { requestId, ok: false, reason: "rate_limit" });
      return { ok: false, error: "Too many tries. Wait a minute and try again." };
    }
    if (!PIN_FORMAT.test(pin) || !pinMatches(pin)) {
      log("warn", "host.login", { requestId, ok: false, reason: "wrong_pin" });
      return { ok: false, error: "That PIN is not right." };
    }
    await startHostSession();
  } catch (error) {
    log("error", "host.login", { requestId, ok: false, message: (error as Error).message });
    return { ok: false, error: `Couldn't check the PIN right now. Try again (ref ${requestId.slice(0, 8)}).` };
  }
  log("info", "host.login", { requestId, ok: true });
  redirect("/host");
}

function setupFromForm(form: FormData) {
  return tripSetupSchema.safeParse({
    destination: String(form.get("destination") ?? ""),
    transportPkr: String(form.get("transportPkr") ?? ""),
    hotelPkr: String(form.get("hotelPkr") ?? ""),
    foodPkr: String(form.get("foodPkr") ?? ""),
    days: String(form.get("days") ?? ""),
    months: String(form.get("months") ?? ""),
  });
}

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

function randomCode() {
  return String(1000 + Math.floor(Math.random() * 9000));
}

export async function createRoom(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return hostAction("create_room", async (requestId) => {
    const parsed = setupFromForm(form);
    if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    const db = adminClient();
    await db.from("rooms").update({ status: "closed" }).eq("status", "open").lt("expires_at", new Date().toISOString());

    const setup = parsed.data;
    for (let attempt = 0; attempt < 10; attempt++) {
      const { data, error } = await db
        .from("rooms")
        .insert({
          code: randomCode(),
          destination: setup.destination,
          transport_pkr: setup.transportPkr,
          hotel_pkr: setup.hotelPkr,
          food_pkr: setup.foodPkr,
          days: setup.days,
          months: setup.months,
        })
        .select("id")
        .single();
      if (!error) {
        await recordHostAction(data.id, requestId, "create_room");
        return { ok: true };
      }
      if (error.code !== "23505") throw error;
    }
    return { ok: false, error: "Couldn't find a free room code. Try again." };
  });
}

export async function updateSetup(roomId: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return hostAction("update_setup", async (requestId) => {
    if (!uuid.safeParse(roomId).success) return { ok: false, error: "Unknown room." };
    const parsed = setupFromForm(form);
    if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    const s = parsed.data;
    const { data, error } = await adminClient()
      .from("rooms")
      .update({
        destination: s.destination,
        transport_pkr: s.transportPkr,
        hotel_pkr: s.hotelPkr,
        food_pkr: s.foodPkr,
        days: s.days,
        months: s.months,
      })
      .eq("id", roomId)
      .eq("status", "open")
      .gt("expires_at", new Date().toISOString())
      .select("id");
    if (error) throw error;
    if (data.length === 0) return { ok: false, error: "The room is closed, so the trip can't be changed." };
    await recordHostAction(roomId, requestId, "update_setup");
    return { ok: true };
  });
}

export async function moderateFriend(roomId: string, friendId: string, decision: "approved" | "hidden"): Promise<ActionResult> {
  return hostAction(decision === "approved" ? "approve" : "hide", async (requestId) => {
    if (!uuid.safeParse(roomId).success || !uuid.safeParse(friendId).success) return { ok: false, error: "Unknown name." };
    const { error } = await adminClient()
      .from("friends")
      .update({ status: decision })
      .eq("id", friendId)
      .eq("room_id", roomId);
    if (error?.message.includes("room_closed")) return { ok: false, error: "The room is closed. You can still hide names." };
    if (error?.message.includes("room_full")) return { ok: false, error: "The room already has 60 friends. Hide someone first." };
    if (error) throw error;
    await recordHostAction(roomId, requestId, decision === "approved" ? "approve" : "hide");
    return { ok: true };
  });
}

export async function approveAllClean(roomId: string): Promise<ActionResult> {
  return hostAction("approve_all_clean", async (requestId) => {
    if (!uuid.safeParse(roomId).success) return { ok: false, error: "Unknown room." };
    const db = adminClient();
    const { data: pending, error } = await db
      .from("friends")
      .select("id")
      .eq("room_id", roomId)
      .eq("status", "pending")
      .eq("guard_label", "clean")
      .order("joined_at");
    if (error) throw error;
    // One at a time, so the 60-friend rule is checked for each name.
    for (const { id } of pending) {
      const res = await db.from("friends").update({ status: "approved" }).eq("id", id);
      if (res.error?.message.includes("room_full")) return { ok: false, error: "The room reached 60 friends." };
      if (res.error?.message.includes("room_closed")) return { ok: false, error: "The room is closed." };
      if (res.error) throw res.error;
    }
    await recordHostAction(roomId, requestId, "approve_all_clean");
    return { ok: true };
  });
}

export async function closeRoom(roomId: string): Promise<ActionResult> {
  return hostAction("close_room", async (requestId) => {
    if (!uuid.safeParse(roomId).success) return { ok: false, error: "Unknown room." };
    const { error } = await adminClient().from("rooms").update({ status: "closed" }).eq("id", roomId);
    if (error) throw error;
    await recordHostAction(roomId, requestId, "close_room");
    return { ok: true };
  });
}

export async function resetRoom(roomId: string): Promise<ActionResult> {
  return hostAction("reset_room", async (requestId) => {
    if (!uuid.safeParse(roomId).success) return { ok: false, error: "Unknown room." };
    // One transaction with one version bump and one projector ping (reset_room, PR #8).
    const { data, error } = await adminClient().rpc("reset_room", { p_room_id: roomId });
    if (error?.code === "23505") return { ok: false, error: "Another open room uses this code. Close it first." };
    if (error) throw error;
    if (!data) return { ok: false, error: "Unknown room." };
    await recordHostAction(roomId, requestId, "reset_room");
    return { ok: true };
  });
}

/** The AI kill switch: off means no model is called at all for this room (names wait for the host). */
export async function setAiEnabled(roomId: string, enabled: boolean): Promise<ActionResult> {
  return hostAction(enabled ? "ai_on" : "ai_off", async (requestId) => {
    if (!uuid.safeParse(roomId).success) return { ok: false, error: "Unknown room." };
    const { error } = await adminClient().from("rooms").update({ ai_enabled: enabled }).eq("id", roomId);
    if (error) throw error;
    await recordHostAction(roomId, requestId, enabled ? "ai_on" : "ai_off");
    return { ok: true };
  });
}

/** Seed demo room: the WiFi-failure backup. Only works on an empty, open room. */
export async function seedDemoRoom(roomId: string): Promise<ActionResult> {
  return hostAction("seed", async (requestId) => {
    if (!uuid.safeParse(roomId).success) return { ok: false, error: "Unknown room." };
    const result = await seedRoom(roomId);
    if (!result.ok) {
      const message = { not_empty: "Seeding only works on an empty room. Reset the room first.", closed: "The room is closed. Reset it first.", unknown_room: "Unknown room." };
      return { ok: false, error: message[result.reason] };
    }
    await recordHostAction(roomId, requestId, "seed");
    return { ok: true };
  });
}
