"use client";
// The host app: the same phone-width mobile layout as the friends' app, shown on the
// host's laptop (and so on the projector). A bottom tab bar switches between Home (the
// trip filling up, invite card, Remind), Friends (names waiting for approval, then
// everyone with what they paid), Trip (where the money goes and Plan our trip) and Admin
// (AI switch, Engineer view, edit, close, reset, seed). No logic lives here: every action
// is the same server action or route as before.
import { useEffect, useState, useTransition } from "react";
import { BellRing, House, Map as MapIcon, Settings, Sparkles, Users } from "lucide-react";
import { AppScreen, Card, ScreenHeader } from "@/components/ui/app-screen";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Appearance } from "@/components/ui/appearance";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/icon-tile";
import { Switch } from "@/components/ui/switch";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Banner, EmptyState, ErrorState, GroupList, GroupRow, Skeleton } from "@/components/ui/states";
import { TabBar, TabPanel, type TabItem } from "@/components/ui/tab-bar";
import { EngineerView } from "@/features/engineer-view/engineer-view";
import { PlanCards } from "@/features/ai-plan/plan-cards";
import { NudgeCard } from "@/features/nudge/nudge-card";
import { formatPkr } from "@/lib/money/format";
import { categoryAmounts } from "./categories";
import { closeRoom, resetRoom, seedDemoRoom, setAiEnabled, type ActionResult } from "./host-actions";
import { FriendsGrid } from "./friends-grid";
import { FunFacts } from "./fun-facts";
import { JoinQr } from "./join-qr";
import { ModerationTray } from "./moderation-tray";
import { TripSetupForm } from "./trip-setup-form";
import { useHostSnapshot } from "./use-host-snapshot";

type Confirm = "close" | "reset" | null;
type Tab = "home" | "friends" | "trip" | "admin";

function Loading() {
  return (
    <AppScreen>
      <Skeleton className="mt-2 h-16 rounded-card" />
      <Skeleton className="h-48 rounded-card" />
      <Skeleton className="h-80 rounded-card" />
    </AppScreen>
  );
}

export function HostDashboard() {
  const { load, connection, refresh } = useHostSnapshot();
  const [tab, setTab] = useState<Tab>("home");
  const [editing, setEditing] = useState(false);
  const [newTrip, setNewTrip] = useState(false);
  const [editKey, setEditKey] = useState(0);
  const [engineer, setEngineer] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const [aiBusy, setAiBusy] = useState<"plan" | "nudge" | null>(null);
  // The AI switch flips at once and shows a spinner until the saved value comes back.
  const [aiTarget, setAiTarget] = useState<boolean | null>(null);
  const savedAi = load.status === "ready" ? load.snapshot?.engineer.aiEnabled : undefined;
  useEffect(() => {
    if (aiTarget !== null && savedAi === aiTarget) setAiTarget(null);
  }, [aiTarget, savedAi]);
  // Re-render when the AI cooldown ends, even if nothing else changes on screen.
  const [, setTick] = useState(0);
  const cooldownUntil = load.status === "ready" ? load.snapshot?.engineer.cooldownUntil : null;
  useEffect(() => {
    if (!cooldownUntil) return;
    const wait = new Date(cooldownUntil).getTime() - Date.now();
    if (wait <= 0) return;
    const id = setTimeout(() => setTick((t) => t + 1), wait + 250);
    return () => clearTimeout(id);
  }, [cooldownUntil]);

  if (load.status === "loading") return <Loading />;

  if (load.status === "error") {
    return (
      <AppScreen className="justify-center">
        <ErrorState title="Couldn't load the room" body="Check the connection and try again." action={<Button block={false} onClick={() => void refresh()}>Try again</Button>} />
      </AppScreen>
    );
  }

  const snapshot = load.snapshot;
  if (!snapshot) {
    return (
      <AppScreen>
        <ScreenHeader title="Plan a trip" subtitle="Step 1 of 2" />
        <p className="px-1 text-subhead text-muted">Where are you going and what will it cost the whole group? Next, you get a code and a QR to share.</p>
        <TripSetupForm onDone={() => void refresh()} />
      </AppScreen>
    );
  }

  const { state, money, pending, roomId, facts } = snapshot;
  const closed = state.status === "closed";
  const nobody = state.friends.length === 0;
  const percent = Math.round(money.progress * 100);

  const cooldownLeft = snapshot.engineer.cooldownUntil ? Math.ceil((new Date(snapshot.engineer.cooldownUntil).getTime() - Date.now()) / 1000) : 0;
  const aiBlocked = !snapshot.engineer.aiEnabled
    ? "AI is resting. Turn it on in Admin to use it."
    : snapshot.engineer.used >= snapshot.engineer.budget
      ? "The AI budget for this room is used up."
      : nobody
        ? "Approve at least one friend first."
        : closed
          ? "The room is closed."
          : cooldownLeft > 0
            ? `Give the AI ${cooldownLeft} seconds to rest.`
            : null;

  // Runs through /api/host/ai (not a server action), so other host buttons stay usable while it works.
  async function runAi(feature: "plan" | "nudge") {
    if (aiBusy) return;
    setAiBusy(feature);
    try {
      const res = await fetch("/api/host/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, feature, idempotencyKey: crypto.randomUUID() }),
      });
      const result = (await res.json().catch(() => ({ ok: false, error: "No answer from the server. Try again." }))) as { ok: boolean; error?: string };
      setActionError(result.ok ? null : (result.error ?? "Something went wrong."));
    } catch {
      setActionError("No connection. Try again.");
    } finally {
      setAiBusy(null);
      void refresh();
    }
  }

  const aiOn = aiTarget ?? snapshot.engineer.aiEnabled;
  function toggleAi(next: boolean) {
    setAiTarget(next);
    void setAiEnabled(roomId, next).then((result) => {
      if (!result.ok) {
        setActionError(result.error);
        setAiTarget(null);
      }
      void refresh();
    }, () => {
      setActionError("No connection. Try again.");
      setAiTarget(null);
    });
  }

  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await action();
      setActionError(result.ok ? null : result.error);
      setConfirm(null);
      void refresh();
    });
  }

  const tabs: TabItem<Tab>[] = [
    { key: "home", label: "Home", icon: House },
    { key: "friends", label: "Friends", icon: Users, badge: pending.length || undefined },
    { key: "trip", label: "Trip", icon: MapIcon },
    { key: "admin", label: "Admin", icon: Settings },
  ];
  const subtitle = `Host · ${state.days} days · ${state.friends.length} ${state.friends.length === 1 ? "friend" : "friends"}`;

  return (
    <AppScreen tabBar={<TabBar label="Host sections" tabs={tabs} value={tab} onChange={setTab} />}>
      <ScreenHeader title={state.destination} subtitle={subtitle} right={<span className="rounded-full bg-accent-soft px-3 py-1 text-footnote font-semibold text-accent-text">Host</span>} />
      {connection === "reconnecting" && <Banner>Reconnecting… the screen refreshes every few seconds until the live link is back.</Banner>}
      {actionError && <Banner tone="danger">{actionError}</Banner>}
      {closed && <Banner tone="danger">This room is closed. Totals are final and nobody can join or pay.</Banner>}

      <TabPanel tab="home" value={tab}>
        <Card label="Trip total" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-subhead font-semibold text-muted">Collected so far</p>
            <p className="money text-[2.5rem] font-bold leading-none tracking-tight text-success-text">
              Rs <NumberTicker value={money.collectedPkr} />
            </p>
            <p className="money text-subhead text-muted">of Rs {formatPkr(money.totalPkr)} · {percent}% paid</p>
          </div>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Share of the trip paid" className="h-2.5 overflow-hidden rounded-full bg-fill">
            <div className="h-full origin-left rounded-full bg-accent transition-transform duration-base ease-out" style={{ transform: `scaleX(${money.progress})` }} />
          </div>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-button bg-surface2 p-3">
              <dt className="text-footnote text-muted">Still owed</dt>
              <dd className="money text-headline">{nobody ? "—" : `Rs ${formatPkr(money.stillOwedPkr)}`}</dd>
            </div>
            <div className="rounded-button bg-surface2 p-3">
              <dt className="text-footnote text-muted">Each person</dt>
              <dd className="money text-headline">{nobody ? "—" : `Rs ${formatPkr(money.friends[0]?.sharePkr ?? 0)}`}</dd>
            </div>
          </dl>
          {!nobody && (
            <Button
              variant="secondary"
              capsule
              className="sm:w-full"
              disabled={Boolean(aiBlocked) || money.stillOwedPkr === 0}
              busy={aiBusy === "nudge"}
              busyLabel="Writing a reminder…"
              onClick={() => void runAi("nudge")}
            >
              <BellRing aria-hidden className="size-5" />
              {money.stillOwedPkr === 0 ? "Everyone has paid" : "Remind everyone who owes"}
            </Button>
          )}
          {aiBlocked && !nobody && <p className="text-center text-footnote text-muted">{aiBlocked}</p>}
        </Card>

        {snapshot.ai.nudge && <NudgeCard nudge={snapshot.ai.nudge} />}

        {pending.length > 0 && (
          <button type="button" onClick={() => setTab("friends")} className="press fade-in flex min-h-tap items-center justify-between gap-3 rounded-card bg-warning-soft px-4 py-3 text-left text-warning-text shadow-card">
            <span className="text-headline">
              {pending.length} waiting for approval
            </span>
            <span className="text-subhead font-semibold">Review</span>
          </button>
        )}

        {!closed && <JoinQr code={state.code} destination={state.destination} />}
        <FunFacts facts={facts} />
      </TabPanel>

      <TabPanel tab="friends" value={tab}>
        <ModerationTray roomId={roomId} pending={pending} onChange={() => void refresh()} />
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-headline">On the trip ({state.friends.length})</h2>
          <FriendsGrid friends={state.friends} money={money.friends} />
        </section>
      </TabPanel>

      <TabPanel tab="trip" value={tab}>
        <GroupList title="Where the money goes" footer={`Rs ${formatPkr(money.totalPkr)} for the whole group.`}>
          {categoryAmounts(state).map(({ key, label, icon: Icon, bg, amount, share }) => (
            <GroupRow key={key} className="py-3">
              <IconTile tone={key}>
                <Icon />
              </IconTile>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-headline">{label}</span>
                  <span className="money whitespace-nowrap text-headline">Rs {formatPkr(amount)}</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-fill" aria-hidden>
                    <div className={`h-full origin-left rounded-full ${bg}`} style={{ transform: `scaleX(${share})` }} />
                  </div>
                  <span className="money w-10 text-right text-footnote text-muted">{Math.round(share * 100)}%</span>
                </div>
              </div>
            </GroupRow>
          ))}
        </GroupList>
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-headline">Trip plan</h2>
          <Button capsule className="sm:w-full" disabled={Boolean(aiBlocked)} busy={aiBusy === "plan"} busyLabel="Planning…" onClick={() => void runAi("plan")}>
            <Sparkles aria-hidden className="size-5" />
            {snapshot.ai.plan ? "Plan again" : "Plan our trip with AI"}
          </Button>
          {aiBlocked && <p className="text-center text-footnote text-muted">{aiBlocked}</p>}
          {snapshot.ai.plan ? <PlanCards plan={snapshot.ai.plan} /> : <EmptyState title="🗺️ No plan yet" body="Tap the button and the AI writes a day-by-day plan inside the budget. Friends see it on their phones." />}
        </section>
      </TabPanel>

      <TabPanel tab="admin" value={tab}>
        <Card label="AI" className="flex items-center justify-between gap-3 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <IconTile tone="accent">
              <Sparkles />
            </IconTile>
            <div className="min-w-0">
              <p className="text-headline">{aiTarget !== null ? (aiOn ? "Turning AI on…" : "Turning AI off…") : aiOn ? "AI on" : "AI resting"}</p>
              <p className="text-footnote text-muted">{aiOn ? "Guard and AI features can run." : "No model is called. Names wait for you."}</p>
            </div>
          </div>
          <Switch checked={aiOn} pending={aiTarget !== null} label="AI kill switch" onChange={toggleAi} />
        </Card>

        <Button variant={engineer ? "primary" : "secondary"} capsule className="sm:w-full" aria-pressed={engineer} onClick={() => setEngineer((e) => !e)}>
          {engineer ? "Hide Engineer view" : "Open Engineer view"}
        </Button>
        {engineer && <EngineerView engineer={snapshot.engineer} />}

        <Appearance />
        <GroupList title="Room">
          <GroupRow>
            <button
              type="button"
              onClick={() => {
                setEditKey((k) => k + 1);
                setNewTrip(true);
              }}
              className="min-h-tap flex-1 text-left text-body text-accent-text"
            >
              Start a new trip
            </button>
          </GroupRow>
          <GroupRow>
            <button
              type="button"
              disabled={closed}
              onClick={() => {
                setEditKey((k) => k + 1);
                setEditing(true);
              }}
              className="min-h-tap flex-1 text-left text-body text-accent-text disabled:text-faint"
            >
              Edit trip
            </button>
          </GroupRow>
          {nobody && pending.length === 0 && !closed && (
            <GroupRow>
              <button type="button" disabled={busy} onClick={() => run(() => seedDemoRoom(roomId))} className="min-h-tap flex-1 text-left text-body text-accent-text">
                {busy ? "Seeding…" : "Seed demo room (18 friends)"}
              </button>
            </GroupRow>
          )}
          <GroupRow>
            <button type="button" disabled={closed} onClick={() => setConfirm("close")} className="min-h-tap flex-1 text-left text-body text-danger-text disabled:text-faint">
              Close room
            </button>
          </GroupRow>
          <GroupRow>
            <button type="button" onClick={() => setConfirm("reset")} className="min-h-tap flex-1 text-left text-body text-danger-text">
              Reset room
            </button>
          </GroupRow>
        </GroupList>
      </TabPanel>

      <BottomSheet open={newTrip} onClose={() => setNewTrip(false)} title="Start a new trip">
        <div className="flex flex-col gap-4">
          <p className="text-subhead text-muted">
            {state.destination} closes for everyone (its totals stay saved), and the new trip gets a new code and QR.
          </p>
          <TripSetupForm
            key={`new-${editKey}`}
            onDone={() => {
              const previous = roomId;
              void closeRoom(previous)
                .catch(() => null)
                .finally(() => {
                  setNewTrip(false);
                  setTab("home");
                  void refresh();
                });
            }}
          />
        </div>
      </BottomSheet>

      <BottomSheet open={editing} onClose={() => setEditing(false)} title="Edit trip">
        <TripSetupForm
          key={editKey}
          roomId={roomId}
          current={state}
          onDone={() => {
            setEditing(false);
            void refresh();
          }}
        />
      </BottomSheet>

      <BottomSheet open={confirm !== null} onClose={() => setConfirm(null)} title={confirm === "reset" ? "Reset the room?" : "Close the room?"}>
        <div className="flex flex-col gap-4">
          <p className="text-body text-muted">
            {confirm === "reset"
              ? "This deletes every friend, payment and AI result in this room and restarts its 3-hour clock. The trip setup stays."
              : "Nobody can join or pay after this. Totals stay on screen. You can still hide names."}
          </p>
          <Button
            variant="destructive"
            capsule
            className="sm:w-full"
            busy={busy}
            busyLabel={confirm === "reset" ? "Resetting…" : "Closing…"}
            onClick={() => run(() => (confirm === "reset" ? resetRoom(roomId) : closeRoom(roomId)))}
          >
            {confirm === "reset" ? "Reset room" : "Close room"}
          </Button>
        </div>
      </BottomSheet>
    </AppScreen>
  );
}
