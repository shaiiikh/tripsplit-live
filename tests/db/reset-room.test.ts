// reset_room: one transaction, one version bump and one projector ping, server only.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { adminClient, anonymousPhone, browserClient, createRoom } from "./local";

const admin = adminClient();

describe("reset_room", () => {
  it("empties the room, reopens it and bumps the version exactly once", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const rows = Array.from({ length: 20 }, (_, i) => ({
      room_id: room.id, user_id: null, first_name: `Seed${i}`, emoji: "🙂",
      status: "approved", guard_label: "clean", seeded: true,
    }));
    await admin.from("friends").insert(rows);
    const { data: own } = await admin
      .from("friends")
      .insert({ room_id: room.id, user_id: phone.userId, first_name: "Payer", emoji: "🙂", status: "approved", guard_label: "clean" })
      .select("id")
      .single();
    await admin.rpc("record_payment", {
      p_room_id: room.id, p_friend_id: own!.id, p_user_id: phone.userId,
      p_amount_pkr: 500, p_method: "jazzcash", p_idempotency_key: randomUUID(),
    });
    await admin.from("events").insert({ room_id: room.id, request_id: randomUUID(), kind: "blocked", reason: "injection", shown_as: "x" });
    await admin.from("rooms").update({ status: "closed" }).eq("id", room.id);

    const before = (await admin.from("rooms").select("version").eq("id", room.id).single()).data!.version;
    const reset = await admin.rpc("reset_room", { p_room_id: room.id });
    expect(reset.error).toBeNull();
    expect(reset.data).toBe(true);

    const after = (await admin.from("rooms").select("version,status,expires_at").eq("id", room.id).single()).data!;
    expect(after.version).toBe(before + 1);
    expect(after.status).toBe("open");
    expect(new Date(after.expires_at).getTime()).toBeGreaterThan(Date.now() + 2.9 * 3600_000);
    for (const table of ["friends", "payments", "events"] as const) {
      const { count } = await admin.from(table).select("*", { count: "exact", head: true }).eq("room_id", room.id);
      expect(count, table).toBe(0);
    }

    // Normal per-row bumps still work after the reset.
    await admin.from("friends").insert({ ...rows[0], first_name: "After" });
    const later = (await admin.from("rooms").select("version").eq("id", room.id).single()).data!.version;
    expect(later).toBeGreaterThan(after.version);
  });

  it("returns false for a room that does not exist", async () => {
    const res = await admin.rpc("reset_room", { p_room_id: randomUUID() });
    expect(res.data).toBe(false);
  });

  it("cannot be called from a browser", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    for (const client of [phone.client, browserClient()]) {
      const res = await client.rpc("reset_room", { p_room_id: room.id });
      expect(res.error?.code).toBe("42501");
    }
  });
});
