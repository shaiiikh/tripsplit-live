// /host: the host's side of the same mobile app. Without a host session it shows the PIN
// sign-in; with one, the host app (plan a trip, invite, approve, AI, admin).
import type { Metadata } from "next";
import { Suspense } from "react";
import { isHost } from "@/features/host/session";
import { HostDashboard } from "@/features/room/host-dashboard";
import { PinForm } from "@/features/host/pin-form";
import { Skeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Host · TripSplit Live", robots: { index: false } };

// The AI routes can take a 20-second model call plus one repair; 60 seconds covers both.
export const maxDuration = 60;

async function HostGate() {
  return (await isHost()) ? <HostDashboard /> : <PinForm />;
}

export default function HostPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-8 h-96 w-full max-w-md rounded-card" />}>
      <HostGate />
    </Suspense>
  );
}
