// Builds everything the projector shows for the host's current room: the public state,
// the waiting names, the money computed from it, and positive fun facts. Called only
// after a host check.
import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { roomMoney } from "@/lib/money/split";
import { pendingFriendsSchema, publicStateSchema, type PendingFriend, type PublicState } from "./schemas";

// Positive facts only. Never "who owes the most": that would shame students in front of
// their class (Prompt 12).
export type FunFacts = { fastestToJoin: string | null; firstToPay: string | null; mostGenerous: string | null };

export type HostSnapshot = {
  roomId: string;
  realtimeTopic: string;
  state: PublicState;
  pending: PendingFriend[];
  money: ReturnType<typeof roomMoney>;
  facts: FunFacts;
};

export async function currentRoomId(): Promise<string | null> {
  const { data, error } = await adminClient()
    .from("rooms")
    .select("id")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

async function firstToPay(roomId: string): Promise<string | null> {
  const { data, error } = await adminClient()
    .from("payments")
    .select("created_at, friends!inner(first_name, status)")
    .eq("room_id", roomId)
    .eq("friends.status", "approved")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.friends.first_name ?? null;
}

function mostGenerous(state: PublicState): string | null {
  let best: PublicState["friends"][number] | null = null;
  for (const f of state.friends) if (f.paid_pkr > 0 && (!best || f.paid_pkr > best.paid_pkr)) best = f;
  return best?.first_name ?? null;
}

export async function hostSnapshot(roomId: string): Promise<HostSnapshot | null> {
  const db = adminClient();
  const [room, state, pending, payer] = await Promise.all([
    db.from("rooms").select("realtime_topic").eq("id", roomId).maybeSingle(),
    db.rpc("room_public_state", { p_room_id: roomId }),
    db.rpc("room_pending_friends", { p_room_id: roomId }),
    firstToPay(roomId),
  ]);
  if (room.error) throw room.error;
  if (state.error) throw state.error;
  if (pending.error) throw pending.error;
  if (!room.data || state.data === null) return null;

  const parsedState = publicStateSchema.parse(state.data);
  const money = roomMoney(
    { transportPkr: parsedState.transport_pkr, hotelPkr: parsedState.hotel_pkr, foodPkr: parsedState.food_pkr },
    parsedState.months,
    parsedState.friends.map((f) => f.paid_pkr),
  );

  return {
    roomId,
    realtimeTopic: room.data.realtime_topic,
    state: parsedState,
    pending: pendingFriendsSchema.parse(pending.data),
    money,
    facts: {
      fastestToJoin: parsedState.friends[0]?.first_name ?? null,
      firstToPay: payer,
      mostGenerous: mostGenerous(parsedState),
    },
  };
}
