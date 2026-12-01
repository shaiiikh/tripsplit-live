// Builds what one phone sees: the trip, its own row (read with its own session, so RLS
// decides), and every approved friend's first name, emoji and amounts. No ids leave the
// server; "this row is you" is worked out here and sent as a flag.
import "server-only";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { paymentStatus, roomMoney, splitShares, monthlySaving, type MonthlySaving, type PaymentStatus } from "@/lib/money/split";
import { publicStateSchema } from "@/features/room/schemas";
import { planOutputSchema, type PlanOutput } from "@/prompts/plan.v1";

export type PhoneFriend = {
  firstName: string;
  emoji: string;
  paidPkr: number;
  sharePkr: number;
  owedPkr: number;
  status: PaymentStatus;
  isMe: boolean;
};

export type PhoneMe = {
  firstName: string;
  emoji: string;
  approval: "pending" | "approved" | "hidden";
  sharePkr: number;
  paidPkr: number;
  owedPkr: number;
  status: PaymentStatus;
  monthlySaving: MonthlySaving;
  /** True while waiting for approval: the share assumes they will be approved next. */
  provisional: boolean;
};

export type PhoneState = {
  version: number;
  room: {
    code: string;
    destination: string;
    days: number;
    months: number;
    status: "open" | "closed";
    transportPkr: number;
    hotelPkr: number;
    foodPkr: number;
  };
  me: PhoneMe | null;
  friends: PhoneFriend[];
  totals: { totalPkr: number; collectedPkr: number; stillOwedPkr: number; progress: number };
  /** The latest AI trip plan, if the host generated one (no names inside). */
  plan: PlanOutput | null;
};

/** The newest room with this code (codes are reused only after a room closes). */
export async function roomByCode(code: string) {
  const { data, error } = await adminClient()
    .from("rooms")
    .select("id, version, status, expires_at, ai_enabled")
    .eq("code", code)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function phoneState(roomId: string): Promise<PhoneState | null> {
  const mine = await createClient();
  const db = adminClient();
  // A guest (no session) has no rows to read; the anon role cannot read friends at all.
  const signedIn = typeof (await mine.auth.getClaims()).data?.claims?.sub === "string";
  const [publicState, own, plan] = await Promise.all([
    db.rpc("room_public_state", { p_room_id: roomId }),
    // RLS returns only the caller's own row.
    signedIn
      ? mine.from("friends").select("id, first_name, emoji, status").eq("room_id", roomId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    db.from("ai_results").select("output").eq("room_id", roomId).eq("feature", "plan").eq("status", "done").order("finished_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (plan.error) throw plan.error;
  if (publicState.error) throw publicState.error;
  if (own.error) throw own.error;
  if (publicState.data === null) return null;
  const state = publicStateSchema.parse(publicState.data);

  const costs = { transportPkr: state.transport_pkr, hotelPkr: state.hotel_pkr, foodPkr: state.food_pkr };
  const money = roomMoney(costs, state.months, state.friends.map((f) => f.paid_pkr));

  let myIndex = -1;
  let me: PhoneMe | null = null;
  if (own.data) {
    const ownPaid = await mine.from("payments").select("amount_pkr").eq("friend_id", own.data.id);
    if (ownPaid.error) throw ownPaid.error;
    const paidPkr = ownPaid.data.reduce((sum, p) => sum + p.amount_pkr, 0);

    if (own.data.status === "approved") {
      const order = await db
        .from("friends")
        .select("id")
        .eq("room_id", roomId)
        .eq("status", "approved")
        .order("joined_at")
        .order("id");
      if (order.error) throw order.error;
      myIndex = order.data.findIndex((f) => f.id === own.data!.id);
      // An approval between the two reads would shift positions; never mark the wrong row.
      if (myIndex >= money.friends.length || order.data.length !== state.friends.length) myIndex = -1;
    }

    const fromRoom = myIndex >= 0 ? money.friends[myIndex] : null;
    const sharePkr = fromRoom?.sharePkr ?? splitShares(money.totalPkr, money.friends.length + 1).at(-1) ?? money.totalPkr;
    const owedPkr = Math.max(0, sharePkr - paidPkr);
    me = {
      firstName: own.data.first_name,
      emoji: own.data.emoji,
      approval: own.data.status,
      sharePkr,
      paidPkr,
      owedPkr,
      status: paymentStatus(sharePkr, paidPkr),
      monthlySaving: monthlySaving(owedPkr, state.months),
      provisional: own.data.status === "pending",
    };
  }

  return {
    version: state.version,
    room: {
      code: state.code,
      destination: state.destination,
      days: state.days,
      months: state.months,
      status: state.status,
      ...costs,
    },
    me,
    friends: state.friends.map((f, i) => ({
      firstName: f.first_name,
      emoji: f.emoji,
      paidPkr: f.paid_pkr,
      sharePkr: money.friends[i].sharePkr,
      owedPkr: money.friends[i].owedPkr,
      status: money.friends[i].status,
      isMe: i === myIndex,
    })),
    plan: planOutputSchema.safeParse(plan.data?.output).data ?? null,
    totals: {
      totalPkr: money.totalPkr,
      collectedPkr: money.collectedPkr,
      stillOwedPkr: money.stillOwedPkr,
      progress: money.progress,
    },
  };
}
