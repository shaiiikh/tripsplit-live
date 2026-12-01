// "Your share" card, right under the hero: the biggest numbers on the phone (Apple Cash
// style), what is paid and still to pay, and the monthly saving with a small progress ring.
import { formatPkr } from "@/lib/money/format";
import type { PhoneMe } from "./phone-state";
import { MoneyChip } from "./people-tab";

function Ring({ progress }: { progress: number }) {
  const r = 16;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 40 40" className="size-10 -rotate-90" aria-hidden>
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="5" className="stroke-fill" />
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-accent" strokeDasharray={`${progress * c} ${c}`} />
    </svg>
  );
}

export function SummaryCard({ me }: { me: PhoneMe }) {
  const progress = me.sharePkr > 0 ? Math.min(1, me.paidPkr / me.sharePkr) : 1;
  const saving = me.monthlySaving === "due-now" ? "Due now" : me.monthlySaving === 0 ? "Nothing left to save" : `Save Rs ${formatPkr(me.monthlySaving)} a month`;

  return (
    <section aria-label="Your share" className="flex flex-col gap-4 rounded-card bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-subhead text-muted">{me.provisional ? "Your share (once approved)" : "Your share"}</p>
          <p className="money text-[2.75rem] font-bold leading-none">Rs {formatPkr(me.sharePkr)}</p>
        </div>
        <MoneyChip owedPkr={me.owedPkr} waiting={me.approval === "pending"} />
      </div>
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-footnote text-muted">Paid</dt>
          <dd className="money text-title3 font-semibold">Rs {formatPkr(me.paidPkr)}</dd>
        </div>
        <div>
          <dt className="text-footnote text-muted">Still to pay</dt>
          <dd className="money text-title3 font-semibold">Rs {formatPkr(me.owedPkr)}</dd>
        </div>
      </dl>
      <div className="flex items-center gap-3 rounded-sm bg-surface2 px-3 py-2">
        <Ring progress={progress} />
        <p className="text-subhead">
          {saving}
          <span className="sr-only">, {Math.round(progress * 100)} percent paid</span>
        </p>
      </div>
    </section>
  );
}
