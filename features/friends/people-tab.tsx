// People tab: inset grouped rows (Settings style). Each row has a round avatar, the first
// name, a thin bar for how much of their share is paid, and a chip: green "Paid", orange
// "Owes Rs 12,000", or grey "Waiting" for my own name before the host approves it. My row
// is pinned on top and marked "You"; everyone else is ordered by who still owes the most.
import { Check, Clock } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState, GroupList, GroupRow } from "@/components/ui/states";
import { formatPkr } from "@/lib/money/format";
import type { PhoneFriend, PhoneMe } from "./phone-state";

export function MoneyChip({ owedPkr, waiting = false }: { owedPkr: number; waiting?: boolean }) {
  const base = "inline-flex min-h-[1.75rem] shrink-0 items-center gap-1 rounded-full px-3 text-subhead font-semibold";
  if (waiting) return <span className={`${base} bg-surface2 text-muted`}>Waiting</span>;
  if (owedPkr <= 0)
    return (
      <span className={`${base} bg-success-soft text-success-text`}>
        <Check aria-hidden className="size-4" strokeWidth={2.5} />
        Paid
      </span>
    );
  return (
    <span className={`${base} bg-warning-soft text-warning-text`}>
      <Clock aria-hidden className="size-4" strokeWidth={2.5} />
      <span className="money">Owes Rs {formatPkr(owedPkr)}</span>
    </span>
  );
}

function PaidBar({ paid, share }: { paid: number; share: number }) {
  const ratio = share > 0 ? Math.min(1, paid / share) : 1;
  return (
    <div className="mt-1 h-1 overflow-hidden rounded-full bg-fill" aria-hidden>
      <div className="h-full origin-left rounded-full bg-accent" style={{ transform: `scaleX(${ratio})` }} />
    </div>
  );
}

function Row({ name, emoji, paid, share, owed, you, waiting }: { name: string; emoji: string; paid: number; share: number; owed: number; you?: boolean; waiting?: boolean }) {
  return (
    <GroupRow>
      <Avatar name={name} emoji={emoji} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="line-clamp-2 break-words text-body">
            {name}
          </span>
          {you && <span className="shrink-0 text-footnote font-semibold text-accent-text">You</span>}
        </p>
        <PaidBar paid={paid} share={share} />
      </div>
      <MoneyChip owedPkr={owed} waiting={waiting} />
    </GroupRow>
  );
}

export function PeopleTab({ me, friends }: { me: PhoneMe | null; friends: PhoneFriend[] }) {
  const others = friends.filter((f) => !f.isMe).sort((a, b) => b.owedPkr - a.owedPkr);
  if (!me && others.length === 0) {
    return <EmptyState title="🏔️ No one here yet" body="Be the first to join this trip." />;
  }
  return (
    <GroupList title="Who still owes" footer="Only first names are shown. The host approves every name first.">
      {me && (
        <Row name={me.firstName} emoji={me.emoji} paid={me.paidPkr} share={me.sharePkr} owed={me.owedPkr} you waiting={me.approval === "pending"} />
      )}
      {others.map((f, i) => (
        <Row key={`${f.firstName}-${f.emoji}-${i}`} name={f.firstName} emoji={f.emoji} paid={f.paidPkr} share={f.sharePkr} owed={f.owedPkr} />
      ))}
    </GroupList>
  );
}
