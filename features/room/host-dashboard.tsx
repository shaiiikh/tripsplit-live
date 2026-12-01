"use client";
// The projector dashboard, always dark, one screen with no horizontal scrolling. The left
// side holds the trip header (big count-ups and a progress bar), then either a large "Scan
// to join" panel while nobody has joined, or the positive fun facts and the friends grid.
// The right side holds the compact QR (once friends are in), the money donut, waiting
// names and room controls. The QR and room code are always on screen while the room is open.
import { useEffect, useState, useTransition } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Banner, ErrorState, Skeleton } from "@/components/ui/states";
import { EngineerView } from "@/features/engineer-view/engineer-view";
import { PlanCards } from "@/features/ai-plan/plan-cards";
import { NudgeCard } from "@/features/nudge/nudge-card";
import { closeRoom, resetRoom, seedDemoRoom, setAiEnabled, type ActionResult } from "./host-actions";
import { FriendsGrid } from "./friends-grid";
import { FunFacts } from "./fun-facts";
import { JoinQr } from "./join-qr";
import { ModerationTray } from "./moderation-tray";
import { MoneyDonut } from "./money-donut";
import { RoomTotals } from "./room-totals";
import { TripSetupForm } from "./trip-setup-form";
import { useHostSnapshot } from "./use-host-snapshot";

type Confirm = "close" | "reset" | null;

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="theme-dark min-h-dvh bg-bg text-text">{children}</div>;
}

export function HostDashboard() {
  const { load, connection, refresh } = useHostSnapshot();
  const [editing, setEditing] = useState(false);
  const [editKey, setEditKey] = useState(0);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const [aiBusy, setAiBusy] = useState<"plan" | "nudge" | null>(null);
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
  // What the big left area shows: friends (default), the AI plan, the nudge, or Engineer view.
  const [view, setView] = useState<"friends" | "plan" | "nudge" | "engineer">("friends");

  if (load.status === "loading") {
    return (
      <Frame>
        <div className="grid grid-cols-[1fr_24rem] gap-6 p-8">
          <div className="flex flex-col gap-6">
            <Skeleton className="h-64 rounded-card" />
            <Skeleton className="h-96 rounded-card" />
          </div>
          <Skeleton className="h-[40rem] rounded-card" />
        </div>
      </Frame>
    );
  }

  if (load.status === "error") {
    return (
      <Frame>
        <div className="p-8">
          <ErrorState title="Couldn't load the room" body="Check the connection and try again." action={<Button block={false} onClick={() => void refresh()}>Try again</Button>} />
        </div>
      </Frame>
    );
  }

  const snapshot = load.snapshot;
  if (!snapshot) {
    return (
      <Frame>
        <div className="mx-auto flex max-w-xl flex-col gap-6 p-8">
          <h1 className="text-large-title">Set up the trip</h1>
          <TripSetupForm onDone={() => void refresh()} />
        </div>
      </Frame>
    );
  }

  const { state, money, pending, roomId, facts } = snapshot;
  const closed = state.status === "closed";
  const nobody = state.friends.length === 0;

  const cooldownLeft = snapshot.engineer.cooldownUntil ? Math.ceil((new Date(snapshot.engineer.cooldownUntil).getTime() - Date.now()) / 1000) : 0;
  const aiBlocked = !snapshot.engineer.aiEnabled
    ? "AI is resting. Turn it on to use these."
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
      if (result.ok) setView(feature);
    } catch {
      setActionError("No connection. Try again.");
    } finally {
      setAiBusy(null);
      void refresh();
    }
  }

  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await action();
      setActionError(result.ok ? null : result.error);
      setConfirm(null);
      void refresh();
    });
  }

  return (
    <Frame>
      <main className="grid min-h-dvh grid-cols-[minmax(0,1fr)_24rem] gap-6 p-6 2xl:grid-cols-[minmax(0,1fr)_28rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="sr-only">{state.destination} trip</h1>
          {connection === "reconnecting" && <Banner>Reconnecting… the screen refreshes every few seconds until the live link is back.</Banner>}
          {actionError && <Banner tone="danger">{actionError}</Banner>}
          {closed && <Banner tone="danger">This room is closed. Totals are final and nobody can join or pay.</Banner>}
          <RoomTotals state={state} money={money} closed={closed} />
          {view === "engineer" ? (
            <EngineerView engineer={snapshot.engineer} />
          ) : view === "plan" && snapshot.ai.plan ? (
            <PlanCards plan={snapshot.ai.plan} large />
          ) : view === "nudge" && snapshot.ai.nudge ? (
            <NudgeCard nudge={snapshot.ai.nudge} />
          ) : nobody && !closed ? (
            <JoinQr code={state.code} variant="hero" />
          ) : (
            <>
              <FunFacts facts={facts} />
              <FriendsGrid friends={state.friends} money={money.friends} />
            </>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          {!closed && !nobody && <JoinQr code={state.code} />}
          <ModerationTray roomId={roomId} pending={pending} onChange={() => void refresh()} />
          <div className="flex items-center justify-between gap-3 rounded-card bg-surface px-4 py-3">
            <div>
              <p className="text-headline">AI {snapshot.engineer.aiEnabled ? "on" : "resting"}</p>
              <p className="text-footnote text-muted">{snapshot.engineer.aiEnabled ? "Guard and AI features can run." : "No model is called. Names wait for you."}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={snapshot.engineer.aiEnabled}
              aria-label="AI kill switch"
              disabled={busy}
              onClick={() => run(() => setAiEnabled(roomId, !snapshot.engineer.aiEnabled))}
              className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-fast ${snapshot.engineer.aiEnabled ? "bg-accent" : "bg-fill"}`}
            >
              <span
                aria-hidden
                className={`absolute top-1 size-6 rounded-full bg-white transition-transform duration-fast ease-out ${snapshot.engineer.aiEnabled ? "translate-x-7" : "translate-x-1"}`}
                style={{ left: 0 }}
              />
            </button>
          </div>
          <div className="flex flex-col gap-2 rounded-card bg-surface p-4">
            <p className="text-headline">AI features</p>
            {aiBlocked && <p className="text-footnote text-muted">{aiBlocked}</p>}
            <div className="flex flex-wrap gap-2">
              <Button
                block={false}
                variant="secondary"
                disabled={Boolean(aiBlocked)}
                busy={aiBusy === "plan"}
                busyLabel="Planning…"
                onClick={() => void runAi("plan")}
              >
                Plan our trip
              </Button>
              <Button
                block={false}
                variant="secondary"
                disabled={Boolean(aiBlocked) || money.stillOwedPkr === 0}
                busy={aiBusy === "nudge"}
                busyLabel="Writing…"
                onClick={() => void runAi("nudge")}
              >
                {money.stillOwedPkr === 0 && !nobody ? "Everyone has paid" : "Nudge who still owes"}
              </Button>
            </div>
          </div>
          <div role="group" aria-label="Show on screen" className="grid grid-cols-2 gap-2">
            {(
              [
                ["friends", "Friends", true],
                ["plan", "Trip plan", Boolean(snapshot.ai.plan)],
                ["nudge", "Nudge", Boolean(snapshot.ai.nudge)],
                ["engineer", "Engineer view", true],
              ] as const
            ).map(([key, label, available]) => (
              <Button key={key} block={false} variant={view === key ? "primary" : "secondary"} aria-pressed={view === key} disabled={!available} onClick={() => setView(key)}>
                {label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              block={false}
              variant="secondary"
              disabled={closed}
              onClick={() => {
                setEditKey((k) => k + 1);
                setEditing(true);
              }}
            >
              Edit trip
            </Button>
            <Button block={false} variant="secondary" disabled={closed} onClick={() => setConfirm("close")}>
              Close room
            </Button>
            <Button block={false} variant="destructive" onClick={() => setConfirm("reset")}>
              Reset room
            </Button>
            {nobody && pending.length === 0 && !closed && (
              <Button block={false} variant="secondary" busy={busy} busyLabel="Seeding…" onClick={() => run(() => seedDemoRoom(roomId))}>
                Seed demo room
              </Button>
            )}
          </div>
          <MoneyDonut state={state} />
        </aside>
      </main>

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
    </Frame>
  );
}
