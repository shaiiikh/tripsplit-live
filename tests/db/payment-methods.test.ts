// The new payment method labels (Raast, Cash) are accepted, and anything else is refused.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { adminClient, anonymousPhone, createRoom } from "./local";

const admin = adminClient();

describe("payment methods", () => {
  it("records Raast and Cash, and refuses an unknown method", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const { data: friend } = await admin
      .from("friends")
      .insert({ room_id: room.id, user_id: phone.userId, first_name: "Raast", emoji: "🙂", status: "approved", guard_label: "clean" })
      .select("id")
      .single();
    const base = { p_room_id: room.id, p_friend_id: friend!.id, p_user_id: phone.userId };
    for (const [method, amount] of [["raast", 100], ["cash", 200]] as const) {
      const res = await admin.rpc("record_payment", { ...base, p_amount_pkr: amount, p_method: method, p_idempotency_key: randomUUID() });
      expect(res.error, method).toBeNull();
    }
    const bad = await admin.rpc("record_payment", { ...base, p_amount_pkr: 300, p_method: "bitcoin" as "cash", p_idempotency_key: randomUUID() });
    expect(bad.error?.code).toBe("22P02");
  });
});
