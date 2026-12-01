// Host access. The PIN from HOST_PIN is compared in constant time; a correct PIN creates a
// random session token kept in an httpOnly cookie, and only its SHA-256 hash is stored.
// Every PIN attempt is counted first (20 a minute, app-wide) and refused when over the
// limit or when the count cannot be checked, so a burst of guesses cannot slip through.
// A host who is already logged in is never affected by the limit.
import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { log } from "@/lib/log/logger";
import { adminClient } from "@/lib/supabase/admin";

const COOKIE = "tsl_host";
const SESSION_SECONDS = 12 * 60 * 60;
const PIN_ATTEMPTS_PER_MINUTE = 20;

const sha256 = (text: string) => createHash("sha256").update(text).digest();

export function pinMatches(pin: string): boolean {
  const expected = process.env.HOST_PIN;
  if (!expected) throw new Error("HOST_PIN is missing. Set it in .env.local and in Vercel.");
  if (!/^\d{6}$/.test(expected)) log("warn", "host.pin_format", { hint: "HOST_PIN should be exactly 6 digits for the passcode pad" });
  return timingSafeEqual(sha256(pin), sha256(expected));
}

/** Counts this attempt, then says whether it may be checked. Fails closed. */
export async function pinAttemptAllowed(): Promise<boolean> {
  const { data, error } = await adminClient().rpc("hit_rate_limit", {
    p_bucket: "pin-attempt",
    p_window_seconds: 60,
    p_limit: PIN_ATTEMPTS_PER_MINUTE,
  });
  return !error && data === true;
}

export async function startHostSession() {
  const token = randomBytes(32).toString("base64url");
  const { error } = await adminClient()
    .from("host_sessions")
    .insert({ token_hash: sha256(token).toString("hex") });
  if (error) throw error;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

/** True for a valid host session. Throws if the database cannot be reached, so a hiccup is never mistaken for "logged out". */
export async function isHost(): Promise<boolean> {
  await connection(); // always per request: the session check uses the current time
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  const { data, error } = await adminClient()
    .from("host_sessions")
    .select("expires_at")
    .eq("token_hash", sha256(token).toString("hex"))
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

export class NotHostError extends Error {
  constructor() {
    super("not_host");
  }
}

export async function requireHost() {
  if (!(await isHost())) throw new NotHostError();
}
