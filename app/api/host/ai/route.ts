// POST /api/host/ai: runs "Plan our trip" or "Nudge" for the host's room. It is a route
// handler rather than a server action because Next.js runs server actions one at a time
// per page: a 45-second AI call would otherwise hold up approve, hide and the kill switch.
import { connection, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isHost } from "@/features/host/session";
import { generate } from "@/lib/ai/generate";
import { log, newRequestId } from "@/lib/log/logger";

export const maxDuration = 60;

const bodySchema = z.object({ roomId: z.uuid(), feature: z.enum(["plan", "nudge"]), idempotencyKey: z.uuid() });

export async function POST(request: NextRequest) {
  await connection();
  const requestId = newRequestId();
  const headers = { "Cache-Control": "no-store", "x-request-id": requestId };
  try {
    if (!(await isHost())) return NextResponse.json({ ok: false, error: "Your host session has ended. Enter the PIN again." }, { status: 401, headers });
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400, headers });
    const { roomId, feature, idempotencyKey } = parsed.data;
    const result = await generate(feature, roomId, idempotencyKey, requestId);
    return NextResponse.json(result.ok ? { ok: true } : { ok: false, error: result.message }, { headers });
  } catch (error) {
    log("error", "host.ai", { requestId, message: (error as Error).message });
    return NextResponse.json({ ok: false, error: `Something went wrong. Try again (ref ${requestId.slice(0, 8)}).` }, { status: 503, headers });
  }
}
