// The phone's top bar: the destination as a large title, trip length and friend count
// above it, and my avatar on the right once I have joined.
import { Avatar } from "@/components/ui/avatar";
import { ScreenHeader } from "@/components/ui/app-screen";

export function TripHero({ destination, days, months, count, me }: { destination: string; days: number; months: number; count: number; me?: { name: string; emoji: string } | null }) {
  const subtitle = `${days} days · ${months === 0 ? "this month" : `in ${months} months`} · ${count} ${count === 1 ? "friend" : "friends"}`;
  return <ScreenHeader title={destination} subtitle={subtitle} right={me ? <Avatar name={me.name} emoji={me.emoji} /> : undefined} />;
}
