"use client";
// Engineer view (SPEC 6): what the AI and the defences are doing, live, so the class can
// watch their attacks get caught. Every AI call with its model, provider, prompt version,
// tokens, latency and whether the output passed validation; every blocked attempt with its
// reason, label and redacted text; the AI budget; and the exact context sent on the last
// generator call. Each row carries the request id that matches the server logs.
import type { Engineer } from "@/features/room/host-snapshot";
import { GroupList, GroupRow } from "@/components/ui/states";

const reasonText: Record<string, string> = {
  injection: "Injection attempt",
  profanity: "Profanity",
  personal_data: "Personal data",
  rate_limit: "Rate limit",
  oversized_amount: "Oversized amount",
  duplicate_device: "Duplicate device",
  room_full: "Room full",
  room_closed: "Room closed",
  invalid_input: "Invalid input",
};

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const ref = (id: string) => id.slice(0, 8);

export function EngineerView({ engineer }: { engineer: Engineer }) {
  const left = Math.max(0, engineer.budget - engineer.used);
  const cooling = engineer.cooldownUntil && new Date(engineer.cooldownUntil).getTime() > Date.now();

  return (
    <section aria-label="Engineer view" className="flex min-w-0 flex-col gap-4">
      <div className="grid grid-cols-3 gap-2">
        <div className="min-w-0 rounded-card bg-surface p-3 shadow-card">
          <p className="text-footnote text-muted">AI</p>
          <p className="text-title3 font-semibold">{engineer.aiEnabled ? "On" : "Resting"}</p>
        </div>
        <div className="min-w-0 rounded-card bg-surface p-3 shadow-card">
          <p className="text-footnote text-muted">AI budget left</p>
          <p className="money text-title3 font-semibold">
            {left} / {engineer.budget}
          </p>
          {cooling && <p className="text-footnote text-muted">Cooling down</p>}
        </div>
        <div className="min-w-0 rounded-card bg-surface p-3 shadow-card">
          <p className="text-footnote text-muted">Blocked so far</p>
          <p className="money text-title3 font-semibold">{engineer.blocked.length}</p>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4">
        <GroupList title="Blocked attempts">
          {engineer.blocked.length === 0 ? (
            <GroupRow>
              <span className="text-subhead text-muted">Nothing blocked yet. Try to break it! 😉</span>
            </GroupRow>
          ) : (
            engineer.blocked.slice(0, 10).map((e) => (
              <GroupRow key={e.id} className="flex-col items-stretch gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-headline text-danger-text">{reasonText[e.reason ?? ""] ?? e.reason}</span>
                  <span className="money text-footnote text-muted">
                    {time(e.createdAt)} · ref {ref(e.requestId)}
                  </span>
                </div>
                {e.shownAs && <p className="break-words font-mono text-subhead">{e.shownAs}</p>}
              </GroupRow>
            ))
          )}
        </GroupList>

        <GroupList title="AI calls">
          {engineer.calls.length === 0 ? (
            <GroupRow>
              <span className="text-subhead text-muted">No AI calls yet.</span>
            </GroupRow>
          ) : (
            engineer.calls.slice(0, 10).map((c) => (
              <GroupRow key={c.id} className="flex-col items-stretch gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-headline">
                    {c.feature} · {c.provider}
                  </span>
                  <span className={c.schemaValid ? "text-footnote font-semibold text-success-text" : "text-footnote font-semibold text-danger-text"}>
                    {c.schemaValid ? "Valid JSON" : c.outcome === "timeout" ? "Timed out" : "Rejected"}
                  </span>
                </div>
                <p className="money text-footnote text-muted">
                  {c.model} · {c.promptVersion} · {c.inputTokens ?? "?"} in / {c.outputTokens ?? "?"} out · {c.latencyMs} ms · ref {ref(c.requestId)}
                </p>
              </GroupRow>
            ))
          )}
        </GroupList>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="px-4 text-footnote uppercase text-muted">Exact context sent on the last plan or nudge</h2>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-card bg-surface p-4 font-mono text-caption shadow-card">
          {engineer.lastContext ? JSON.stringify(engineer.lastContext, null, 2) : "No plan or nudge yet. Only first names, counts and amounts are ever sent."}
        </pre>
      </section>
    </section>
  );
}
