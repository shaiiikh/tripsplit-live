// Friends tab: one card of rows. Each row has the friend's avatar, first name, what they
// have paid so far, and a chip: green "Paid", orange "Owes Rs 12,000", or grey "Waiting"
// for my own name before the host approves it. My row is pinned on top and marked "You".
import { Check, Clock } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState, GroupList, GroupRow } from "@/components/ui/states";
import { formatPkr } from "@/lib/money/format";
import type { PhoneFriend, PhoneMe } from "./phone-state";

export function MoneyChip({ owedPkr, waiting = false }: { owedPkr: number; waiting?: boolean }) {
  const base = "inline-flex min-h-[1.75rem] shrink-0 items-center gap-1 rounded-full px-3 text-footnote font-semibold";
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

function Row({ name, emoji, paid, owed, you, waiting }: { name: string; emoji: string; paid: number; owed: number; you?: boolean; waiting?: boolean }) {
  return (
    <GroupRow className="py-3">
      <Avatar name={name} emoji={emoji} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="line-clamp-2 break-words text-headline">{name}</span>
          {you && <span className="shrink-0 rounded-full bg-accent-soft px-2 text-caption font-semibold text-accent-text">You</span>}
        </p>
        <p className="money text-footnote text-muted">
          {you ? "You paid" : "Paid"} Rs {formatPkr(paid)}
        </p>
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
    <GroupList title={`Friends (${others.length + (me ? 1 : 0)})`} footer="Only first names are shown. The host approves every name first.">
      {me && <Row name={me.firstName} emoji={me.emoji} paid={me.paidPkr} owed={me.owedPkr} you waiting={me.approval === "pending"} />}
      {others.map((f, i) => (
        <Row key={`${f.firstName}-${f.emoji}-${i}`} name={f.firstName} emoji={f.emoji} paid={f.paidPkr} owed={f.owedPkr} />
      ))}
    </GroupList>
  );
}
