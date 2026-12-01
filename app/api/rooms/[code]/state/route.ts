// GET /api/rooms/<code>/state: what one phone sees, polled every few seconds.
// The ETag is built first from cheap facts (room id, version, open or closed, and who is
// asking), so an unchanged room answers 304 after one small query. Any change to friends
// or payments bumps the version, so the ETag always changes when the answer would.
// 404 for an unknown code, 503 when the database cannot be reached. Never cached by a CDN.
import { connection, NextResponse, type NextRequest } from "next/server";
import { phoneState, roomByCode } from "@/features/friends/phone-state";
import { createClient } from "@/lib/supabase/server";
import { log, newRequestId } from "@/lib/log/logger";

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  await connection();
  const requestId = newRequestId();
  const headers: Record<string, string> = { "Cache-Control": "private, no-store", "x-request-id": requestId };
  const { code } = await params;
  if (!/^\d{4}$/.test(code)) return NextResponse.json({ error: "not_found" }, { status: 404, headers });

  try {
    const room = await roomByCode(code);
    if (!room) return NextResponse.json({ error: "not_found" }, { status: 404, headers });

    const open = room.status === "open" && new Date(room.expires_at).getTime() > Date.now();
    const claims = (await (await createClient()).auth.getClaims()).data?.claims;
    const who = typeof claims?.sub === "string" ? claims.sub.slice(0, 8) : "guest";
    const etag = `W/"${room.id.slice(0, 8)}-${room.version}-${open ? "open" : "closed"}-${who}"`;
    headers.ETag = etag;
    if (request.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers });

    const state = await phoneState(room.id);
    if (!state) return NextResponse.json({ error: "not_found" }, { status: 404, headers });
    return NextResponse.json(state, { headers });
  } catch (error) {
    log("error", "phone.state", { requestId, message: (error as Error).message });
    return NextResponse.json({ error: "unavailable", requestId }, { status: 503, headers });
  }
}
