/**
 * `npm run seed`: creates a demo room on LOCAL Supabase and fills it with 18 friends, so the
 * whole projector can run from one laptop with no WiFi at all (`npm run dev` + local
 * Supabase in Docker). It refuses any non-local database. On production, use the "Seed demo
 * room" button on the host screen instead.
 */
import { adminClient } from "@/lib/supabase/admin";
import { seedRoom } from "@/features/room/seed";

async function main() {
  const host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  if (host !== "127.0.0.1" && host !== "localhost") {
    console.error(`Refusing to seed ${host}: this script is for local Supabase only. Use the Seed button on the host screen.`);
    process.exit(1);
  }
  const db = adminClient();
  await db.from("rooms").update({ status: "closed" }).eq("status", "open");
  const code = String(1000 + Math.floor(Math.random() * 9000));
  const { data: room, error } = await db
    .from("rooms")
    .insert({ code, destination: "Hunza", transport_pkr: 90000, hotel_pkr: 120000, food_pkr: 60000, days: 3, months: 3 })
    .select("id")
    .single();
  if (error) throw error;
  const result = await seedRoom(room.id);
  console.log(result.ok ? `Seeded room ${code} with ${result.friends} friends. Open http://localhost:3000/host` : `Seed failed: ${result.reason}`);
}

void main();
