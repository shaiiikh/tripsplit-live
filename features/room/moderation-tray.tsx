"use client";
// Names waiting for approval. They never appear in the friends grid until the host
// approves them. This tray is on the projected screen too, so a name the AI did not mark
// clean stays masked until the host taps "Show". "Approve all clean" takes only clean
// names; unchecked names are approved one by one.
import { useState, useTransition } from "react";
import { Eye } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Banner, GroupList, GroupRow } from "@/components/ui/states";
import { approveAllClean, moderateFriend, type ActionResult } from "./host-actions";
import type { PendingFriend } from "./schemas";

const labelText: Record<PendingFriend["guard_label"], string> = {
  clean: "Clean",
  unchecked: "Not checked by AI",
  profanity: "Profanity",
  injection: "Injection",
  personal_data: "Personal data",
};

export function ModerationTray({ roomId, pending, onChange }: { roomId: string; pending: PendingFriend[]; onChange: () => void }) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  // Which button is working, so only that one shows a spinner.
  const [acting, setActing] = useState<string | null>(null);
  const cleanCount = pending.filter((p) => p.guard_label === "clean").length;

  function run(action: () => Promise<ActionResult>, key = "all") {
    setActing(key);
    startTransition(async () => {
      const result = await action();
      setError(result.ok ? null : result.error);
      setActing(null);
      onChange();
    });
  }

  return (
    <section aria-label="Waiting for approval" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-headline">Waiting ({pending.length})</h2>
        {cleanCount > 0 && (
          <Button block={false} variant="secondary" busy={acting === "all"} busyLabel="Approving…" disabled={busy && acting !== "all"} onClick={() => run(() => approveAllClean(roomId))}>
            Approve {cleanCount} clean
          </Button>
        )}
      </div>
      {error && <Banner tone="danger">{error}</Banner>}
      {pending.length === 0 ? (
        <p className="px-1 text-subhead text-muted">No one is waiting. New names appear here first.</p>
      ) : (
        <GroupList>
          {pending.map((p) => {
            const masked = p.guard_label !== "clean" && !revealed.has(p.friend_id);
            return (
              <GroupRow key={p.friend_id} className="flex-wrap">
                <Avatar name={masked ? p.friend_id : p.first_name} emoji={masked ? "❔" : p.emoji} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body" title={masked ? undefined : p.first_name}>
                    {masked ? "Name hidden" : p.first_name}
                  </p>
                  <p className="text-footnote text-muted">{labelText[p.guard_label]}</p>
                </div>
                <div className="ml-auto flex shrink-0 items-center gap-2">
                {masked && (
                  <Button
                    block={false}
                    variant="plain"
                    aria-label="Show this name on screen"
                    onClick={() => setRevealed((s) => new Set(s).add(p.friend_id))}
                  >
                    <Eye aria-hidden className="size-5" />
                  </Button>
                )}
                <Button block={false} variant="destructive" busy={acting === `hide:${p.friend_id}`} busyLabel="Hiding…" disabled={busy && acting !== `hide:${p.friend_id}`} onClick={() => run(() => moderateFriend(roomId, p.friend_id, "hidden"), `hide:${p.friend_id}`)}>
                  Hide
                </Button>
                <Button block={false} busy={acting === `ok:${p.friend_id}`} busyLabel="Approving…" disabled={busy && acting !== `ok:${p.friend_id}`} onClick={() => run(() => moderateFriend(roomId, p.friend_id, "approved"), `ok:${p.friend_id}`)}>
                  Approve
                </Button>
                </div>
              </GroupRow>
            );
          })}
        </GroupList>
      )}
    </section>
  );
}
