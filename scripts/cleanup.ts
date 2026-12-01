/**
 * `npm run cleanup -- --yes-delete-everything`: deletes all room data after the workshop:
 * every room (friends, payments, events, AI calls and results go with it), rate-limit
 * counters, host sessions, and every anonymous Supabase user. Trip data is personal
 * enough (first names) that it should not outlive the class.
 *
 * It works on whichever database the env points at. Run it against production only on
 * purpose, after the workshop:
 *   node --env-file=.env.local --conditions=react-server --import tsx scripts/cleanup.ts --yes-delete-everything
 * Without the flag it only counts what it would delete.
 */
import { adminClient } from "@/lib/supabase/admin";

const CONFIRM = process.argv.includes("--yes-delete-everything");

async function count(table: "rooms" | "friends" | "payments" | "events" | "ai_calls" | "rate_hits" | "host_sessions") {
  const { count, error } = await adminClient().from(table).select("*", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

async function anonymousUsers() {
  const ids: string[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await adminClient().auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    ids.push(...data.users.filter((u) => u.is_anonymous).map((u) => u.id));
    if (data.users.length < 1000) break;
  }
  return ids;
}

async function main() {
  const host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  const tables = ["rooms", "friends", "payments", "events", "ai_calls", "rate_hits", "host_sessions"] as const;
  const before = Object.fromEntries(await Promise.all(tables.map(async (t) => [t, await count(t)])));
  const anon = await anonymousUsers();
  console.log(`Database: ${host}`);
  console.log("Rows:", before, "Anonymous users:", anon.length);

  if (!CONFIRM) {
    console.log("Dry run. Add --yes-delete-everything to delete all of the above.");
    return;
  }

  const db = adminClient();
  // Deleting rooms cascades to friends, payments, events, AI calls and AI results.
  for (const [table, column] of [["rooms", "id"], ["rate_hits", "bucket"], ["host_sessions", "token_hash"]] as const) {
    const { error } = await db.from(table).delete().not(column, "is", null);
    if (error) throw error;
  }
  const { error: orphanError } = await db.from("events").delete().is("room_id", null);
  if (orphanError) throw orphanError;
  await db.from("ai_calls").delete().is("room_id", null);
  for (const id of anon) {
    const { error } = await db.auth.admin.deleteUser(id);
    if (error) throw error;
  }
  await db.from("provider_health").update({ consecutive_failures: 0, cooldown_until: null }).in("provider", ["paranine", "gemini"]);
  const after = Object.fromEntries(await Promise.all(tables.map(async (t) => [t, await count(t)])));
  console.log("Deleted. Rows now:", after, "Anonymous users deleted:", anon.length);
}

void main();
