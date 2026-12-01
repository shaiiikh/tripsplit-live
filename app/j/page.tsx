// /j: type the 4-digit room code shown on the host's screen (the QR code skips this).
import type { Metadata } from "next";
import { AppScreen } from "@/components/ui/app-screen";
import { Brand } from "@/components/ui/brand";
import { CodeForm } from "@/features/friends/code-form";

export const metadata: Metadata = { title: "Join a trip · TripSplit Live" };

export default function JoinPage() {
  return (
    <AppScreen className="justify-center gap-8">
      <Brand size="lg" />
      <div className="flex flex-col gap-1 px-1">
        <h1 className="text-title1 font-bold">Join a trip</h1>
        <p className="text-subhead text-muted">Enter the 4-digit code on the host&apos;s screen, or scan the QR code.</p>
      </div>
      <CodeForm />
    </AppScreen>
  );
}
