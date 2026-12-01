// GET /api/host/snapshot: the projector's view of the host's current room. Host session
// required (401 without one). A database problem answers 503, never 401, so a hiccup does
// not log the projector out in front of the class.
import { connection, NextResponse } from "next/server";
import { isHost } from "@/features/host/session";
import { currentRoomId, hostSnapshot } from "@/features/room/host-snapshot";
import { log, newRequestId } from "@/lib/log/logger";

export async function GET() {
  // Mark the route as per-request before the try block, so Next.js can handle the
  // prerender signal itself instead of our catch logging it as an error.
  await connection();
  const requestId = newRequestId();
  const headers = { "Cache-Control": "no-store", "x-request-id": requestId };
  try {
    if (!(await isHost())) return NextResponse.json({ error: "not_host" }, { status: 401, headers });
    const roomId = await currentRoomId();
    const snapshot = roomId ? await hostSnapshot(roomId) : null;
    return NextResponse.json({ snapshot }, { headers });
  } catch (error) {
    log("error", "host.snapshot", { requestId, message: (error as Error).message });
    return NextResponse.json({ error: "unavailable", requestId }, { status: 503, headers });
  }
}
