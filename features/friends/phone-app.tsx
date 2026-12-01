"use client";
// The phone app for one trip. It shows a designed state for every situation: loading,
// unknown code, error, closed room, removed by the host, not yet joined (sign-up), and the
// trip itself with a bottom tab bar: Home (my balance and the group), Friends, and Trip
// (where the money goes and the AI plan). A payment saved while offline is retried
// until the server confirms it.
import { useCallback, useEffect, useState } from "react";
import { House, Map as MapIcon, Users } from "lucide-react";
import { AppScreen } from "@/components/ui/app-screen";
import { Appearance } from "@/components/ui/appearance";
import { Button } from "@/components/ui/button";
import { Banner, EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { TabBar, TabPanel, type TabItem } from "@/components/ui/tab-bar";
import { markPaid } from "./actions";
import { JoinForm } from "./join-form";
import { clearOutbox, readOutbox } from "./outbox";
import { PaySheet } from "./pay-sheet";
import { PeopleTab } from "./people-tab";
import { SummaryCard } from "./summary-card";
import { GroupProgress } from "./summary-tab";
import { TripHero } from "./trip-hero";
import { TripTab } from "./trip-tab";
import { usePhoneState } from "./use-phone-state";

type Tab = "home" | "friends" | "trip";
const TABS: TabItem<Tab>[] = [
  { key: "home", label: "Home", icon: House },
  { key: "friends", label: "Friends", icon: Users },
  { key: "trip", label: "Trip", icon: MapIcon },
];

export function PhoneApp({ code }: { code: string }) {
  const { load, reconnecting, refresh } = usePhoneState(code);
  const [tab, setTab] = useState<Tab>("home");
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
      <AppScreen>
        <Skeleton className="h-36 rounded-card" />
        <Skeleton className="h-48 rounded-card" />
        <Skeleton className="h-64 rounded-card" />
      </AppScreen>
    );
  }
  if (load.status === "not_found") {
    return (
      <AppScreen>
        <EmptyState title={`🔎 No trip with code ${code}`} body="Check the 4-digit code on the screen and try again." action={<Button block={false} variant="secondary" onClick={() => (window.location.href = "/j")}>Enter a code</Button>} />
      </AppScreen>
    );
  }
  if (load.status === "error") {
    return (
      <AppScreen>
        <ErrorState title="Couldn't load the trip" body="Check your connection. We'll keep trying." action={<Button block={false} variant="secondary" onClick={() => void refresh()}>Try again</Button>} />
      </AppScreen>
    );
  }

  const { room, me, friends, totals } = load.state;
  const closed = room.status === "closed";
  const removed = me?.approval === "hidden";
  const hero = <TripHero destination={room.destination} days={room.days} months={room.months} count={friends.length} me={me && !removed ? { name: me.firstName, emoji: me.emoji } : null} />;
  const banner = (
    <>
      {reconnecting && <Banner>{"Reconnecting… your changes will be sent when you're back online."}</Banner>}
      {outboxPending && !reconnecting && <Banner>Sending your payment…</Banner>}
    </>
  );

  if (removed) {
    return (
      <AppScreen>
        {hero}
        <EmptyState title="👋 You're no longer on this trip" body="The host removed your name. Ask them if this is a mistake." />
      </AppScreen>
    );
  }

  if (!me && !closed) {
    return (
      <AppScreen>
        {hero}
        {banner}
        <JoinForm code={code} onJoined={() => void refresh()} />
      </AppScreen>
    );
  }

  const paidUp = me ? me.owedPkr === 0 && me.approval === "approved" : false;
  const paidCount = friends.filter((f) => f.owedPkr === 0).length;

  return (
    <AppScreen tabBar={<TabBar label="Trip sections" tabs={TABS} value={tab} onChange={setTab} />}>
      {hero}
      {banner}
      {closed && <Banner tone="danger">This trip is closed. The totals below are final.</Banner>}
      {me?.approval === "pending" && <Banner>Waiting for the host to tap Approve on the big screen. Your share is a preview until then.</Banner>}

      <TabPanel tab="home" value={tab}>
        {me ? (
          <SummaryCard
            me={me}
            action={
              !closed && (
                <Button capsule className="sm:w-full" disabled={paidUp} onClick={() => setPaying(true)}>
                  {paidUp ? "All paid 🎉" : "Mark as paid"}
                </Button>
              )
            }
          />
        ) : (
          <EmptyState title="👀 You're viewing a closed trip" body="Joining is closed, but you can see the totals." />
        )}
        <GroupProgress totals={totals} paidCount={paidCount} friendCount={friends.length} />
      </TabPanel>
      <TabPanel tab="friends" value={tab}>
        <PeopleTab me={me} friends={friends} />
      </TabPanel>
      <TabPanel tab="trip" value={tab}>
        <TripTab room={room} totalPkr={totals.totalPkr} plan={load.state.plan} />
        <Appearance />
      </TabPanel>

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
    </AppScreen>
  );
}
