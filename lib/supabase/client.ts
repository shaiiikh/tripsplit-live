// Browser Supabase client. Only the host screen uses it (for live Realtime pings);
// phones never load it.
import { createBrowserClient } from "@supabase/ssr";
import { supabasePublicEnv } from "./env";

export function createClient() {
  const { url, publishableKey } = supabasePublicEnv();
  return createBrowserClient(url, publishableKey);
}
