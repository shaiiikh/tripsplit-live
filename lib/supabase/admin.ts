// Service-role Supabase client. It bypasses RLS, so it lives only in server code and is
// used only after the caller has been checked (a host session, or a phone's own session
// for its own row). `server-only` makes the build fail if a client component imports it.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabasePublicEnv } from "./env";

export function adminClient() {
  const { url } = supabasePublicEnv();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing. Copy .env.example to .env.local and fill it in.");
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
