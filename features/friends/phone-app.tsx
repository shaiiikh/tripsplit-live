"use client";
// The phone screen for one trip. It shows a designed state for every situation: loading,
// unknown code, error, closed room, removed by the host, not yet joined, and the trip
// itself (hero, "Your share" card, People / Trip / Summary tabs and the "Mark as paid"
// bar). A payment saved while offline is retried until the server confirms it.
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ActionBar, Banner, EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { markPaid } from "./actions";
import { JoinForm } from "./join-form";
import { clearOutbox, readOutbox } from "./outbox";
import { PaySheet } from "./pay-sheet";
import { PeopleTab } from "./people-tab";
import { SummaryCard } from "./summary-card";
import { SummaryTab } from "./summary-tab";
import { TripHero } from "./trip-hero";
import { TripTab } from "./trip-tab";
import { usePhoneState } from "./use-phone-state";

const TABS = ["People", "Trip", "Summary"] as const;
type Tab = (typeof TABS)[number];

function Page({ children, bar }: { children: React.ReactNode; bar?: React.ReactNode }) {
  return (
    <>
      <main className="pt-safe px-screen mx-auto flex w-full max-w-xl flex-col gap-6 pb-8 pt-4 lg:max-w-4xl">{children}</main>
      {bar && (
        <>
          <div aria-hidden className="h-24" />
          <ActionBar>{bar}</ActionBar>
        </>
      )}
    </>
  );
}

export function PhoneApp({ code }: { code: string }) {
  const { load, reconnecting, refresh } = usePhoneState(code);
  const [tab, setTab] = useState<Tab>("People");
  const [paying, setPaying] = useState(false);
  const [outboxPending, setOutboxPending] = useState(false);

  // Background retry for a payment saved while offline or before a refresh.
  const flushOutbox = useCallback(async () => {
    const pending = readOutbox(code);
    setOutboxPending(Boolean(pending));
    if (!pending || !navigator.onLine) return;
    const result = await markPaid({ code, amount: pending.amount, method: pending.method, idempotencyKey: pending.key }).catch(() => null);
    // Keep it for the next try on a network error or a temporary failure; clear it on a final answer.
    if (result && (result.ok || !result.retry)) {
      clearOutbox(code, pending.key);
      setOutboxPending(false);
      void refresh();
    }
  }, [code, refresh]);

  useEffect(() => {
    void flushOutbox();
    const retry = () => void flushOutbox();
    window.addEventListener("online", retry);
    const id = setInterval(retry, 10_000);
    return () => {
      window.removeEventListener("online", retry);
      clearInterval(id);
    };
  }, [flushOutbox]);

  if (load.status === "loading") {
    return (
      <Page>
        <Skeleton className="h-36 rounded-card" />
        <Skeleton className="h-48 rounded-card" />
        <Skeleton className="h-64 rounded-card" />
      </Page>
    );
  }
  if (load.status === "not_found") {
    return (
      <Page>
        <EmptyState title={`🔎 No trip with code ${code}`} body="Check the 4-digit code on the screen and try again." action={<Button block={false} variant="secondary" onClick={() => (window.location.href = "/j")}>Enter a code</Button>} />
      </Page>
    );
  }
  if (load.status === "error") {
    return (
      <Page>
        <ErrorState title="Couldn't load the trip" body="Check your connection. We'll keep trying." action={<Button block={false} variant="secondary" onClick={() => void refresh()}>Try again</Button>} />
      </Page>
    );
  }

  const { room, me, friends, totals } = load.state;
  const closed = room.status === "closed";
  const removed = me?.approval === "hidden";
  const banner = (
    <>
      {reconnecting && <Banner>{"Reconnecting… your changes will be sent when you're back online."}</Banner>}
      {outboxPending && !reconnecting && <Banner>Sending your payment…</Banner>}
    </>
  );

  if (removed) {
    return (
      <Page>
        <TripHero destination={room.destination} days={room.days} months={room.months} count={friends.length} />
        <EmptyState title="👋 You're no longer on this trip" body="The host removed your name. Ask them if this is a mistake." />
      </Page>
    );
  }

  if (!me && !closed) {
    return (
      <Page>
        <TripHero destination={room.destination} days={room.days} months={room.months} count={friends.length} />
        {banner}
        <JoinForm code={code} onJoined={() => void refresh()} />
      </Page>
    );
  }

  return (
    <Page
      bar={
        me && !closed ? (
          <Button capsule className="sm:w-full" disabled={me.owedPkr === 0 && me.approval === "approved"} onClick={() => setPaying(true)}>
            {me.owedPkr === 0 && me.approval === "approved" ? "All paid 🎉" : "Mark as paid"}
          </Button>
        ) : undefined
      }
    >
      <TripHero destination={room.destination} days={room.days} months={room.months} count={friends.length} />
      {banner}
      {closed && <Banner tone="danger">This trip is closed. The totals below are final.</Banner>}
      {me?.approval === "pending" && <Banner>Waiting for the host to tap Approve on the big screen. Your share is a preview until then.</Banner>}

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-6">
          {me ? <SummaryCard me={me} /> : <EmptyState title="👀 You're viewing a closed trip" body="Joining is closed, but you can see the totals." />}
        </div>

        <div className="flex flex-col gap-4">
          <div
            role="tablist"
            aria-label="Trip sections"
            className="grid grid-cols-3 gap-1 rounded-button bg-fill p-1"
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
              const next = TABS[(TABS.indexOf(tab) + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
              setTab(next);
              document.getElementById(`tab-${next}`)?.focus();
            }}
          >
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                id={`tab-${t}`}
                aria-selected={tab === t}
                aria-controls={`panel-${t}`}
                tabIndex={tab === t ? 0 : -1}
                onClick={() => setTab(t)}
                className={cn("min-h-tap rounded-sm text-subhead font-semibold", tab === t ? "bg-surface text-text" : "text-muted")}
              >
                {t}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="panel-People" aria-labelledby="tab-People" hidden={tab !== "People"}>
            <PeopleTab me={me} friends={friends} />
          </div>
          <div role="tabpanel" id="panel-Trip" aria-labelledby="tab-Trip" hidden={tab !== "Trip"}>
            <TripTab room={room} totalPkr={totals.totalPkr} />
          </div>
          <div role="tabpanel" id="panel-Summary" aria-labelledby="tab-Summary" hidden={tab !== "Summary"}>
            <SummaryTab totals={totals} plan={load.state.plan} />
          </div>
        </div>
      </div>

      {me && (
        <PaySheet
          code={code}
          open={paying}
          suggested={me.owedPkr}
          onClose={() => setPaying(false)}
          onSaved={() => {
            void flushOutbox();
            void refresh();
          }}
        />
      )}
    </Page>
  );
}
