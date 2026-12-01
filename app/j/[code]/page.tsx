// /j/<code>: the phone screen for one trip (opened from the QR code). The static shell
// (skeleton) is prerendered; the code is read inside Suspense at request time.
import type { Metadata } from "next";
import { Suspense } from "react";
import { PhoneApp } from "@/features/friends/phone-app";
import { Skeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Your trip · TripSplit Live", robots: { index: false } };

async function Trip({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PhoneApp code={code} />;
}

export default function TripPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="pt-safe px-screen mx-auto flex w-full max-w-md flex-col gap-5 pt-4">
          <Skeleton className="h-36 rounded-card" />
          <Skeleton className="h-48 rounded-card" />
        </main>
      }
    >
      <Trip params={params} />
    </Suspense>
  );
}
