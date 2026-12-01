// Connects tests to the LOCAL Supabase stack only. It reads the URL and keys from
// `supabase status` and refuses anything that is not localhost, so a test can never
// touch production.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type LocalStatus = { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string };

function readLocalStatus(): LocalStatus {
  const raw = execSync("npx supabase@3.4.0 status -o json", { encoding: "utf8" });
  const status = JSON.parse(raw.slice(raw.indexOf("{"))) as LocalStatus;
  const host = new URL(status.API_URL).hostname;
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error(`Refusing to run database tests against ${host}: local Supabase only.`);
  }
  return status;
}

const local = readLocalStatus();

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

export function adminClient(): SupabaseClient {
  return createClient(local.API_URL, local.SERVICE_ROLE_KEY, noSession);
}

export function browserClient(): SupabaseClient {
  return createClient(local.API_URL, local.ANON_KEY, noSession);
}

export async function anonymousPhone() {
  const client = browserClient();
  const { data, error } = await client.auth.signInAnonymously();
  if (error || !data.user) throw error ?? new Error("anonymous sign-in returned no user");
  return { client, userId: data.user.id };
}

export async function createRoom(overrides: Record<string, unknown> = {}) {
  const code = String(Math.floor(1000 + Math.random() * 9000));
  const { data, error } = await adminClient()
    .from("rooms")
    .insert({
      code,
      destination: "Hunza",
      transport_pkr: 90000,
      hotel_pkr: 60000,
      food_pkr: 30001,
      days: 3,
      months: 3,
      ...overrides,
    })
    .select()
    .single();
  if (error) throw error;
  return data as { id: string; code: string; realtime_topic: string; version: number };
}
