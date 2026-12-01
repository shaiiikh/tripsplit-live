"use client";
// A friendly screen if the host page itself fails, instead of Next's default crash page.
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";

export default function HostError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="pt-safe px-screen mx-auto flex min-h-dvh w-full max-w-md items-center justify-center">
      <ErrorState
        title="The host screen hit a problem"
        body="Your room and everyone's payments are safe. Try again."
        action={<Button block={false} onClick={reset}>Try again</Button>}
      />
    </main>
  );
}
