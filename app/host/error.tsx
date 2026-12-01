"use client";
// A friendly screen if the host page itself fails, instead of Next's default crash page.
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";

export default function HostError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="theme-dark flex min-h-dvh items-center justify-center bg-bg p-8 text-text">
      <ErrorState
        title="The host screen hit a problem"
        body="Your room and everyone's payments are safe. Try again."
        action={<Button block={false} onClick={reset}>Try again</Button>}
      />
    </main>
  );
}
