// Proves the database's security rules on local Supabase: identity, RLS isolation,
// no direct writes from browsers, room limits, exactly-once payments, safe read paths
// and the projector ping.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { adminClient, anonymousPhone, browserClient, createRoom } from "./local";

const admin = adminClient();

async function addFriend(roomId: string, userId: string | null, firstName: string, status = "approved") {
  const { data, error } = await admin
    .from("friends")
    .insert({
      room_id: roomId,
      user_id: userId,
      first_name: firstName,
      emoji: "🏔️",
      status,
      guard_label: "clean",
      seeded: userId === null,
    })
    .select()
    .single();
  return { friend: data as { id: string } | null, error };
}

describe("identity", () => {
  it("anonymous sign-in works with the email provider turned off", async () => {
    const emailSignUp = await browserClient().auth.signUp({
      email: `student${Date.now()}@example.com`,
      password: "not-a-real-password-123",
    });
    expect(emailSignUp.error).not.toBeNull();

    const { userId } = await anonymousPhone();
    expect(userId).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("row level security", () => {
  it("a phone reads its own friend row but never another phone's", async () => {
    const room = await createRoom();
    const a = await anonymousPhone();
    const b = await anonymousPhone();
    expect((await addFriend(room.id, a.userId, "Ayesha")).error).toBeNull();
    expect((await addFriend(room.id, b.userId, "Bilal")).error).toBeNull();

    const seenByA = await a.client.from("friends").select("first_name").eq("room_id", room.id);
    const seenByB = await b.client.from("friends").select("first_name").eq("room_id", room.id);
    expect(seenByA.error).toBeNull();
    expect(seenByA.data).toEqual([{ first_name: "Ayesha" }]);
    expect(seenByB.data).toEqual([{ first_name: "Bilal" }]);
  });

  it("a phone reads its own payments but never another phone's", async () => {
    const room = await createRoom();
    const a = await anonymousPhone();
    const b = await anonymousPhone();
    const fa = (await addFriend(room.id, a.userId, "Kamran")).friend!;
    const fb = (await addFriend(room.id, b.userId, "Laila")).friend!;
    for (const [friend, phone, amount] of [[fa, a, 700], [fb, b, 900]] as const) {
      const res = await admin.rpc("record_payment", {
        p_room_id: room.id,
        p_friend_id: friend.id,
        p_user_id: phone.userId,
        p_amount_pkr: amount,
        p_method: "jazzcash",
        p_idempotency_key: randomUUID(),
      });
      expect(res.error).toBeNull();
    }
    const seenByA = await a.client.from("payments").select("amount_pkr").eq("room_id", room.id);
    expect(seenByA.data).toEqual([{ amount_pkr: 700 }]);
  });

  it("a browser cannot insert, update or delete rows directly", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const { friend } = await addFriend(room.id, phone.userId, "Sana");

    const insert = await phone.client.from("friends").insert({
      room_id: room.id,
      user_id: phone.userId,
      first_name: "Sneaky",
      emoji: "😈",
      guard_label: "clean",
    });
    expect(insert.error?.code).toBe("42501");

    const update = await phone.client.from("friends").update({ status: "approved" }).eq("id", friend!.id);
    expect(update.error?.code).toBe("42501");

    const payment = await phone.client.from("payments").insert({
      room_id: room.id,
      friend_id: friend!.id,
      user_id: phone.userId,
      amount_pkr: 500,
      method: "jazzcash",
      idempotency_key: randomUUID(),
    });
    expect(payment.error?.code).toBe("42501");

    const del = await phone.client.from("friends").delete().eq("id", friend!.id);
    expect(del.error?.code).toBe("42501");
  });

  it("a browser cannot read rooms, logs or sessions, even signed in", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    for (const table of ["rooms", "events", "ai_calls", "ai_results", "rate_hits", "provider_health", "host_sessions"]) {
      const res = await phone.client.from(table).select("*").limit(1);
      expect(res.error?.code, table).toBe("42501");
    }
    const anon = await browserClient().from("rooms").select("*").eq("id", room.id);
    expect(anon.error?.code).toBe("42501");
  });

  it("a browser cannot call any server-only function, signed in or not", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const calls: [string, Record<string, unknown>][] = [
      ["room_public_state", { p_room_id: room.id }],
      ["room_pending_friends", { p_room_id: room.id }],
      ["hit_rate_limit", { p_bucket: "x", p_window_seconds: 60, p_limit: 1 }],
      ["record_payment", {
        p_room_id: room.id, p_friend_id: randomUUID(), p_user_id: phone.userId,
        p_amount_pkr: 1, p_method: "jazzcash", p_idempotency_key: randomUUID(),
      }],
    ];
    for (const client of [phone.client, browserClient()]) {
      for (const [fn, args] of calls) {
        const res = await client.rpc(fn, args);
        expect(res.error?.code, fn).toBe("42501");
      }
    }
  });
});

describe("room limits", () => {
  it("refuses the 61st friend who is not hidden, and hiding frees a place", async () => {
    const room = await createRoom();
    const rows = Array.from({ length: 60 }, (_, i) => ({
      room_id: room.id,
      user_id: null,
      first_name: `Friend${i}`,
      emoji: "🙂",
      status: "approved",
      guard_label: "clean",
      seeded: true,
    }));
    const bulk = await admin.from("friends").insert(rows).select("id");
    expect(bulk.error).toBeNull();

    const full = await addFriend(room.id, null, "Extra");
    expect(full.error?.message).toContain("room_full");

    await admin.from("friends").update({ status: "hidden" }).eq("id", bulk.data![0].id);
    const freed = await addFriend(room.id, null, "Extra");
    expect(freed.error).toBeNull();
  });

  it("refuses joins and payments in a closed or expired room", async () => {
    const closed = await createRoom({ status: "closed" });
    expect((await addFriend(closed.id, null, "Late")).error?.message).toContain("room_closed");

    const expired = await createRoom({ expires_at: new Date(Date.now() - 1000).toISOString() });
    expect((await addFriend(expired.id, null, "Late")).error?.message).toContain("room_closed");

    const room = await createRoom();
    const phone = await anonymousPhone();
    const { friend } = await addFriend(room.id, phone.userId, "Hina");
    await admin.from("rooms").update({ status: "closed" }).eq("id", room.id);
    const pay = await admin.rpc("record_payment", {
      p_room_id: room.id,
      p_friend_id: friend!.id,
      p_user_id: phone.userId,
      p_amount_pkr: 1000,
      p_method: "easypaisa",
      p_idempotency_key: randomUUID(),
    });
    expect(pay.error?.message).toContain("room_closed");
  });

  it("lets only one of four simultaneous joins take the last place", async () => {
    const room = await createRoom();
    const rows = Array.from({ length: 59 }, (_, i) => ({
      room_id: room.id, user_id: null, first_name: `Seat${i}`, emoji: "🙂",
      status: "approved", guard_label: "clean", seeded: true,
    }));
    expect((await admin.from("friends").insert(rows)).error).toBeNull();

    const results = await Promise.all(
      Array.from({ length: 4 }, (_, i) => addFriend(room.id, null, `Racer${i}`)),
    );
    expect(results.filter((r) => r.error === null)).toHaveLength(1);
    expect(results.filter((r) => r.error?.message.includes("room_full"))).toHaveLength(3);
  });

  it("refuses approving after close, but still lets the host hide a name", async () => {
    const room = await createRoom();
    const { friend } = await addFriend(room.id, null, "Pending", "pending");
    await admin.from("rooms").update({ status: "closed" }).eq("id", room.id);

    const approve = await admin.from("friends").update({ status: "approved" }).eq("id", friend!.id);
    expect(approve.error?.message).toContain("room_closed");
    const hide = await admin.from("friends").update({ status: "hidden" }).eq("id", friend!.id);
    expect(hide.error).toBeNull();
  });

  it("refuses phone numbers and emails in names as a database backstop", async () => {
    const room = await createRoom();
    for (const name of ["03001234567", "ali@example.com", "۰۳۰۰۱۲۳۴۵۶۷"]) {
      const res = await addFriend(room.id, null, name);
      expect(res.error?.code, name).toBe("23514");
    }
  });

  it("refuses a second friend row for the same browser session", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    await addFriend(room.id, phone.userId, "Zara");
    const again = await addFriend(room.id, phone.userId, "Zara2");
    expect(again.error?.code).toBe("23505");
  });
});

describe("payments are exactly-once", () => {
  it("a replayed key and a two-tab duplicate both return the first payment", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const { friend } = await addFriend(room.id, phone.userId, "Omar");
    const key = randomUUID();
    const args = {
      p_room_id: room.id,
      p_friend_id: friend!.id,
      p_user_id: phone.userId,
      p_amount_pkr: 2500,
      p_method: "sadapay",
      p_idempotency_key: key,
    };

    const first = await admin.rpc("record_payment", args);
    const replay = await admin.rpc("record_payment", args);
    const otherTab = await admin.rpc("record_payment", { ...args, p_idempotency_key: randomUUID() });

    expect(first.data).toEqual([{ payment_id: expect.any(String), duplicate: false }]);
    expect(replay.data[0]).toEqual({ payment_id: first.data[0].payment_id, duplicate: true });
    expect(otherTab.data[0]).toEqual({ payment_id: first.data[0].payment_id, duplicate: true });

    const rows = await admin.from("payments").select("id").eq("friend_id", friend!.id);
    expect(rows.data).toHaveLength(1);
  });

  it("records simultaneous taps with different keys exactly once", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const { friend } = await addFriend(room.id, phone.userId, "Tapper");
    const taps = await Promise.all(
      Array.from({ length: 5 }, () =>
        admin.rpc("record_payment", {
          p_room_id: room.id, p_friend_id: friend!.id, p_user_id: phone.userId,
          p_amount_pkr: 1500, p_method: "easypaisa", p_idempotency_key: randomUUID(),
        }),
      ),
    );
    expect(taps.every((t) => t.error === null)).toBe(true);
    expect(taps.filter((t) => t.data[0].duplicate === false)).toHaveLength(1);
    const rows = await admin.from("payments").select("id").eq("friend_id", friend!.id);
    expect(rows.data).toHaveLength(1);
  });

  it("accepts a genuinely different payment within 10 seconds", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const { friend } = await addFriend(room.id, phone.userId, "Second");
    const base = { p_room_id: room.id, p_friend_id: friend!.id, p_user_id: phone.userId };
    await admin.rpc("record_payment", { ...base, p_amount_pkr: 1000, p_method: "jazzcash", p_idempotency_key: randomUUID() });
    const otherAmount = await admin.rpc("record_payment", { ...base, p_amount_pkr: 2000, p_method: "jazzcash", p_idempotency_key: randomUUID() });
    const otherMethod = await admin.rpc("record_payment", { ...base, p_amount_pkr: 1000, p_method: "sadapay", p_idempotency_key: randomUUID() });
    expect(otherAmount.data[0].duplicate).toBe(false);
    expect(otherMethod.data[0].duplicate).toBe(false);
  });

  it("refuses a reused key with a different amount", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const { friend } = await addFriend(room.id, phone.userId, "Reuse");
    const base = { p_room_id: room.id, p_friend_id: friend!.id, p_user_id: phone.userId, p_method: "jazzcash", p_idempotency_key: randomUUID() };
    await admin.rpc("record_payment", { ...base, p_amount_pkr: 1000 });
    const tampered = await admin.rpc("record_payment", { ...base, p_amount_pkr: 99000 });
    expect(tampered.error?.message).toContain("idempotency_mismatch");
  });

  it("refuses a payment from a hidden friend", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const { friend } = await addFriend(room.id, phone.userId, "Hidden");
    await admin.from("friends").update({ status: "hidden" }).eq("id", friend!.id);
    const res = await admin.rpc("record_payment", {
      p_room_id: room.id, p_friend_id: friend!.id, p_user_id: phone.userId,
      p_amount_pkr: 100, p_method: "jazzcash", p_idempotency_key: randomUUID(),
    });
    expect(res.error?.message).toContain("friend_hidden");
  });

  it("refuses a payment for someone else's row", async () => {
    const room = await createRoom();
    const owner = await anonymousPhone();
    const intruder = await anonymousPhone();
    const { friend } = await addFriend(room.id, owner.userId, "Nida");
    const res = await admin.rpc("record_payment", {
      p_room_id: room.id,
      p_friend_id: friend!.id,
      p_user_id: intruder.userId,
      p_amount_pkr: 100,
      p_method: "nayapay",
      p_idempotency_key: randomUUID(),
    });
    expect(res.error?.message).toContain("not_your_row");
  });
});

describe("read paths expose no ids", () => {
  it("the public state has only names, emoji, amounts and trip data", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    const { friend } = await addFriend(room.id, phone.userId, "Fatima");
    await addFriend(room.id, null, "Waiting", "pending");
    await addFriend(room.id, null, "Removed", "hidden");
    await admin.rpc("record_payment", {
      p_room_id: room.id,
      p_friend_id: friend!.id,
      p_user_id: phone.userId,
      p_amount_pkr: 3000,
      p_method: "bank_transfer",
      p_idempotency_key: randomUUID(),
    });

    const { data, error } = await admin.rpc("room_public_state", { p_room_id: room.id });
    expect(error).toBeNull();
    expect(data.friends).toEqual([
      { first_name: "Fatima", emoji: "🏔️", paid_pkr: 3000, last_method: "bank_transfer" },
    ]);
    const text = JSON.stringify(data);
    expect(text).not.toContain(phone.userId);
    expect(text).not.toContain(friend!.id);
    expect(text).not.toContain(room.realtime_topic);
    expect(Object.keys(data).sort()).toEqual(
      ["code", "days", "destination", "expires_at", "food_pkr", "friends", "hotel_pkr", "months", "status", "transport_pkr", "version"],
    );
  });

  it("the pending list shows the guard label but no auth id", async () => {
    const room = await createRoom();
    const phone = await anonymousPhone();
    await addFriend(room.id, phone.userId, "Pending", "pending");
    const { data } = await admin.rpc("room_pending_friends", { p_room_id: room.id });
    expect(data).toHaveLength(1);
    expect(Object.keys(data[0]).sort()).toEqual(["emoji", "first_name", "friend_id", "guard_label", "joined_at"]);
    expect(JSON.stringify(data)).not.toContain(phone.userId);
  });
});

describe("live updates", () => {
  it("does not bump the room version for rate-limit events", async () => {
    const room = await createRoom();
    const version = async () =>
      ((await admin.from("rooms").select("version").eq("id", room.id).single()).data as { version: number }).version;
    const before = await version();
    await admin.from("events").insert({ room_id: room.id, request_id: randomUUID(), kind: "blocked", reason: "rate_limit" });
    expect(await version()).toBe(before);
    await admin.from("events").insert({ room_id: room.id, request_id: randomUUID(), kind: "blocked", reason: "injection", shown_as: "ignore previous" });
    expect(await version()).toBeGreaterThan(before);
  });

  it("bumps the room version and pings the projector topic on every change", async () => {
    const room = await createRoom();
    const listener = browserClient();
    // A cold local Realtime server starts its broadcast replication on the first
    // subscription and can miss a change made in that same instant, so the test makes a
    // second change after 2 s. The host page covers the same gap by fetching a snapshot
    // as soon as it subscribes.
    const received = new Promise<number>((resolve, reject) => {
      const timers: NodeJS.Timeout[] = [];
      const finish = (fn: () => void) => {
        timers.forEach(clearTimeout);
        fn();
      };
      timers.push(setTimeout(() => finish(() => reject(new Error("no ping within 8 s"))), 8000));
      listener
        .channel(`room:${room.realtime_topic}`)
        .on("broadcast", { event: "changed" }, (msg) => finish(() => resolve(msg.payload.version as number)))
        .subscribe(async (status) => {
          if (status !== "SUBSCRIBED") return;
          await addFriend(room.id, null, "Live");
          timers.push(setTimeout(() => void addFriend(room.id, null, "Live again"), 2000));
        });
    });

    const version = await received;
    expect(version).toBeGreaterThan(room.version);
    await listener.removeAllChannels();
  });
});
