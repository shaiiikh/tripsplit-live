// Fills an empty room with a realistic demo group: 18 friends with first names and emoji,
// already approved, with a mix of paid, partly paid and unpaid. It is the backup for when
// the lab WiFi fails: the projector still shows a live-looking trip from one laptop.
// Seeded friends have no device (user_id is null), so no phone can act as them.
import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { splitShares } from "@/lib/money/split";
import type { PaymentMethod } from "./labels";

const PEOPLE: [string, string][] = [
  ["Ayesha", "🏔️"], ["Bilal", "🚙"], ["Sana", "🌸"], ["Hamza", "🏏"], ["Zainab", "📸"], ["Usman", "⚽"],
  ["Maryam", "☕"], ["Ali", "🎒"], ["Fatima", "📚"], ["Hassan", "🎧"], ["Hira", "🌙"], ["Omar", "🧭"],
  ["Aiman", "🍉"], ["Saad", "🔥"], ["Noor", "⭐"], ["Danish", "🚲"], ["Iqra", "🌈"], ["Talha", "⛺"],
];

const METHODS: PaymentMethod[] = ["jazzcash", "easypaisa", "sadapay", "nayapay", "raast", "bank_transfer", "cash"];

export type SeedResult = { ok: true; friends: number } | { ok: false; reason: "not_empty" | "closed" | "unknown_room" };

export async function seedRoom(roomId: string): Promise<SeedResult> {
  const db = adminClient();
  const { data: room, error: roomError } = await db.from("rooms").select("status, expires_at, transport_pkr, hotel_pkr, food_pkr").eq("id", roomId).maybeSingle();
  if (roomError) throw roomError;
  if (!room) return { ok: false, reason: "unknown_room" };
  if (room.status !== "open" || new Date(room.expires_at).getTime() <= Date.now()) return { ok: false, reason: "closed" };

  const { count, error: countError } = await db.from("friends").select("id", { count: "exact", head: true }).eq("room_id", roomId);
  if (countError) throw countError;
  if ((count ?? 0) > 0) return { ok: false, reason: "not_empty" };

  const start = Date.now() - PEOPLE.length * 20_000;
  const { data: friends, error } = await db
    .from("friends")
    .insert(
      PEOPLE.map(([first_name, emoji], i) => ({
        room_id: roomId,
        user_id: null,
        first_name,
        emoji,
        status: "approved" as const,
        guard_label: "clean" as const,
        seeded: true,
        joined_at: new Date(start + i * 20_000).toISOString(),
      })),
    )
    .select("id, joined_at")
    .order("joined_at");
  if (error) throw error;

  // Shares as the room will compute them, so "paid" really means the full share.
  const shares = splitShares(room.transport_pkr + room.hotel_pkr + room.food_pkr, friends.length);
  const payments = friends.flatMap((f, i) => {
    const pattern = i % 3; // 0 paid in full, 1 partly paid, 2 not yet
    if (pattern === 2) return [];
    const amount = Math.min(100_000, pattern === 0 ? shares[i] : Math.max(1, Math.round(shares[i] * 0.4)));
    return [{
      room_id: roomId,
      friend_id: f.id,
      user_id: null,
      amount_pkr: amount,
      method: METHODS[i % METHODS.length],
      idempotency_key: crypto.randomUUID(),
      created_at: new Date(start + i * 20_000 + 60_000).toISOString(),
    }];
  });
  if (payments.length > 0) {
    const { error: payError } = await db.from("payments").insert(payments);
    if (payError) throw payError;
  }
  return { ok: true, friends: friends.length };
}
