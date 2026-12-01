// /host: the projector screen. Without a host session it shows the PIN form; with one,
// the live dashboard. Phones get a short note instead of a squeezed dashboard.
import type { Metadata } from "next";
import { Suspense } from "react";
import { isHost } from "@/features/host/session";
import { HostDashboard } from "@/features/room/host-dashboard";
import { PinForm } from "@/features/host/pin-form";
import { Skeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Host · TripSplit Live", robots: { index: false } };

// The AI buttons run here as server actions: a 20-second model call plus one repair fits in 60 seconds.
export const maxDuration = 60;

async function HostGate() {
  return (await isHost()) ? <HostDashboard /> : <PinForm />;
}

export default function HostPage() {
  return (
    <>
      <main className="pt-safe pb-safe px-screen flex min-h-dvh items-center justify-center text-center md:hidden">
        <div className="flex max-w-xs flex-col gap-2">
          <h1 className="text-title2 font-semibold">Open this on a laptop</h1>
          <p className="text-body text-muted">The host screen is made for a projector. To join the trip, scan the QR code instead.</p>
        </div>
      </main>
      <div className="hidden md:block">
        <Suspense fallback={<Skeleton className="m-8 h-96 rounded-card" />}>
          <HostGate />
        </Suspense>
      </div>
    </>
  );
}
