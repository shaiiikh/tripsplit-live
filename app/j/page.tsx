// /j: type the 4-digit room code shown on the projector.
import type { Metadata } from "next";
import { CodeForm } from "@/features/friends/code-form";

export const metadata: Metadata = { title: "Join a trip · TripSplit Live" };

export default function JoinPage() {
  return (
    <main className="pt-safe px-screen mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 pb-8">
      <div className="px-4">
        <h1 className="text-large-title">Join a trip</h1>
        <p className="text-body text-muted">Enter the 4-digit code on the screen.</p>
      </div>
      <CodeForm />
    </main>
  );
}
