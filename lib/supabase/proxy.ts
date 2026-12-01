// Refreshes the Supabase session cookie on every request when one exists, so server
// code sees a current session. It never redirects: the app has no login pages.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublicEnv } from "./env";

export async function updateSession(request: NextRequest) {
  const { url, publishableKey } = supabasePublicEnv();
  let response = NextResponse.next({ request });

  // Create a new client per request (Fluid compute shares globals between requests).
  const supabase = createServerClient(
    url,
    publishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, { ...options, httpOnly: true }),
          );
        },
      },
    },
  );

  // getClaims() must run right after the client is created: it refreshes an expired
  // session and writes the new cookies through setAll above.
  await supabase.auth.getClaims();

  return response;
}
