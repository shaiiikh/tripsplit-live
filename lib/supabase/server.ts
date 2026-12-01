// Server Supabase client bound to the caller's session cookies, so RLS sees who is asking.
// Create a new client inside each request; never keep one in a module-level variable.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublicEnv } from "./env";

export async function createClient() {
  const { url, publishableKey } = supabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            // httpOnly: no script in the page can read the session (phones never use the browser client).
            cookieStore.set(name, value, { ...options, httpOnly: true }),
          );
        } catch {
          // Server Components cannot set cookies; the proxy refreshes the session instead.
        }
      },
    },
  });
}
