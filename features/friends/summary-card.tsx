// The Home tab's balance card: one huge number, red for what I still owe and green once
// I'm paid up (Cash App / Splitwise style), the monthly saving, a progress bar, and the
// main action. The number counts up when a payment lands.
import type { ReactNode } from "react";
import { CircleCheck } from "lucide-react";
import { NumberTicker } from "@/components/ui/number-ticker";
import { formatPkr } from "@/lib/money/format";
import { cn } from "@/lib/utils";
import type { PhoneMe } from "./phone-state";

export function SummaryCard({ me, action }: { me: PhoneMe; action?: ReactNode }) {
  const paidUp = me.owedPkr === 0 && me.approval === "approved";
  const progress = me.sharePkr > 0 ? Math.min(1, me.paidPkr / me.sharePkr) : 1;
  const percent = Math.round(progress * 100);
  const saving =
    me.monthlySaving === "due-now" ? "Due now" : me.monthlySaving === 0 ? "Nothing left to save" : `Save Rs ${formatPkr(me.monthlySaving)} a month`;

  return (
    <section aria-label="Your balance" className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-card">
      <div className="flex flex-col gap-1">
        <p className="flex items-center gap-1 text-subhead font-semibold text-muted">
          {paidUp && <CircleCheck aria-hidden className="size-4 text-success-text" />}
          {paidUp ? "You're all paid up" : me.provisional ? "Your share (once approved)" : "You still owe"}
        </p>
        <p className={cn("money text-[3rem] font-bold leading-none tracking-tight", paidUp ? "text-success-text" : "text-danger-text")}>
          Rs <NumberTicker value={paidUp ? me.paidPkr : me.owedPkr} />
        </p>
        <p className="text-subhead text-muted">{paidUp ? "Thank you! Your share is covered." : saving}</p>
      </div>
      <div className="flex flex-col gap-2">
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Share of your part paid"
          className="h-2 overflow-hidden rounded-full bg-fill"
        >
          <div className="h-full origin-left rounded-full bg-accent transition-transform duration-base ease-out" style={{ transform: `scaleX(${progress})` }} />
        </div>
        <p className="money text-footnote text-muted">
          Rs {formatPkr(me.paidPkr)} of Rs {formatPkr(me.sharePkr)} · {percent}%
        </p>
      </div>
      {action}
    </section>
  );
}
