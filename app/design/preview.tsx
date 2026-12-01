"use client";
// Interactive design preview: every token and component in one place, laid out like the
// phone screens (grouped page, Settings-style lists, Wallet-style balance) plus a dark
// projector sample. Switch the system theme to check light and dark mode.
import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { NumberTicker } from "@/components/ui/number-ticker";
import { ActionBar, Banner, EmptyState, ErrorState, GroupList, GroupRow, Skeleton, StatusChip } from "@/components/ui/states";

const friends = [
  { emoji: "🏔️", name: "Ayesha", paid: 45001, status: "paid" },
  { emoji: "🚙", name: "Bilal", paid: 20000, status: "partly" },
  { emoji: "🍎", name: "Sana", paid: 0, status: "owes" },
  { emoji: "🎒", name: "Muhammad Abdullah Kh…", paid: 0, status: "owes" },
] as const;

export function DesignPreview() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [owed, setOwed] = useState(45000);

  function pay() {
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setSheetOpen(false);
      setOwed((o) => Math.max(0, o - 5000));
    }, 1200);
  }

  return (
    <div>
      <main className="pt-safe px-screen mx-auto flex max-w-xl flex-col gap-6 pb-8">
        <header className="pt-4">
          <p className="text-subhead text-muted">Hunza trip · Room 4821</p>
          <h1 className="text-large-title">Design system</h1>
        </header>

        <section aria-label="Your share" className="flex flex-col gap-1 rounded-card bg-surface p-5">
          <p className="text-subhead text-muted">You still owe</p>
          <p className="text-[3rem] font-semibold leading-none">
            <span className="money">Rs </span>
            <NumberTicker value={owed} />
          </p>
          <p className="pt-1 text-subhead text-muted">Save Rs 15,000 a month for 3 months</p>
          <div className="pt-3">
            <StatusChip status={owed === 0 ? "paid" : owed < 45000 ? "partly" : "owes"} />
          </div>
        </section>

        <GroupList title="Who still owes" footer="First names only. Pending names stay hidden until the host approves them.">
          {friends.map((f) => (
            <GroupRow key={f.name}>
              <span aria-hidden className="text-title3">
                {f.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-body">{f.name}</p>
                <p className="money text-footnote text-muted">Rs {f.paid.toLocaleString("en-PK")} paid</p>
              </div>
              <StatusChip status={f.status} />
            </GroupRow>
          ))}
        </GroupList>

        <FieldGroup footer={<p className="px-4 text-footnote text-muted">Whole rupees, up to Rs 100,000.</p>}>
          <Field label="First name" placeholder="Ayesha" maxLength={20} />
          <Field label="Amount (Rs)" inputMode="numeric" defaultValue="1e9" error="Use digits only, like 5000 or 5,000." />
        </FieldGroup>

        <section className="flex flex-col gap-3" aria-label="Buttons">
          <Button block>Primary</Button>
          <Button block variant="secondary">
            Secondary
          </Button>
          <Button block variant="destructive">
            Reset room
          </Button>
          <Button block busy>
            Mark as paid
          </Button>
          <Button block variant="plain">
            Plain link
          </Button>
        </section>

        <section className="flex flex-col gap-3" aria-label="States">
          <div className="flex flex-col gap-2 rounded-card bg-surface p-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Banner>Reconnecting… your change will be sent when you are back online.</Banner>
          <Banner tone="danger">This room is closed. Totals are final.</Banner>
          <EmptyState title="Waiting for friends" body="Scan the QR code on the screen to join the trip." />
          <ErrorState title="Couldn't load the trip" body="Check your connection and try again." action={<Button variant="secondary" block={false}>Try again</Button>} />
        </section>

        <section aria-label="Projector sample" className="theme-dark flex flex-col gap-4 rounded-card bg-bg p-6 text-text">
          <p className="text-footnote uppercase text-muted">Projector (always dark)</p>
          <p className="text-display font-semibold">
            <span className="money">Rs </span>
            <NumberTicker value={270001} />
          </p>
          <div className="flex flex-wrap gap-2">
            <StatusChip status="paid" />
            <StatusChip status="partly" />
            <StatusChip status="owes" />
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-fill">
            <div className="h-full w-2/3 rounded-full bg-accent" />
          </div>
        </section>
      </main>
      {/* Leaves room so the last card is never hidden under the action bar. */}
      <div aria-hidden className="h-32" />

      <ActionBar>
        <Button block capsule className="sm:w-full" onClick={() => setSheetOpen(true)}>
          Mark as paid
        </Button>
      </ActionBar>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Mark as paid">
        <div className="flex flex-col gap-4">
          <FieldGroup>
            <Field label="Amount (Rs)" inputMode="numeric" placeholder="5,000" />
          </FieldGroup>
          <p className="px-4 text-footnote text-muted">A label only. No money moves and no account details are collected.</p>
          <Button block capsule className="sm:w-full" busy={sending} onClick={pay}>
            Save
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
