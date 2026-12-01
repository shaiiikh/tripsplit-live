"use client";
// Interactive half of the design preview: the bottom sheet and the count-up need state.
import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Banner, EmptyState, ErrorState, Skeleton, StatusChip } from "@/components/ui/states";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </section>
  );
}

export function DesignPreview() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [total, setTotal] = useState(180001);

  return (
    <main className="pt-safe pb-safe px-safe mx-auto flex max-w-3xl flex-col gap-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Design system</h1>
        <p className="text-muted">Tokens, components and states. Switch your system theme to check dark mode.</p>
      </header>

      <Section title="Numbers">
        <p className="text-display font-semibold">
          Rs <NumberTicker value={total} />
        </p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setTotal((t) => t + 12500)}>Add Rs 12,500</Button>
          <Button variant="secondary" onClick={() => setTotal(180001)}>
            Reset
          </Button>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="ghost">Ghost</Button>
          <Button busy>Sending</Button>
          <Button size="lg">Large</Button>
        </div>
      </Section>

      <Section title="Fields">
        <Field label="First name" hint="1 to 20 characters" placeholder="Ayesha" />
        <Field label="Amount (Rs)" inputMode="numeric" error="Whole rupees only, up to 100,000." defaultValue="1e9" />
      </Section>

      <Section title="Status">
        <div className="flex flex-wrap gap-2">
          <StatusChip status="paid" />
          <StatusChip status="partly" />
          <StatusChip status="owes" />
        </div>
      </Section>

      <Section title="Loading, banners, empty and error">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-6 w-1/2" />
        </div>
        <Banner>Reconnecting… your change will be sent when you are back online.</Banner>
        <Banner tone="danger">This room is closed. Totals are final.</Banner>
        <EmptyState title="Waiting for friends" body="Scan the QR code on the screen to join the trip." />
        <ErrorState
          title="Couldn't load the trip"
          body="Check your connection and try again."
          action={<Button variant="secondary">Try again</Button>}
        />
      </Section>

      <Section title="Bottom sheet">
        <Button onClick={() => setSheetOpen(true)}>Mark as paid</Button>
        <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Mark as paid">
          <div className="flex flex-col gap-4">
            <Field label="Amount (Rs)" inputMode="numeric" placeholder="5,000" />
            <p className="text-sm text-muted">This is a label only. No money moves and no account details are collected.</p>
            <Button size="lg" onClick={() => setSheetOpen(false)}>
              Save
            </Button>
          </div>
        </BottomSheet>
      </Section>
    </main>
  );
}
