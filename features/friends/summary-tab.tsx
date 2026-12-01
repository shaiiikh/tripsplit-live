// The group's progress on the Home tab: collected out of the total, a progress bar and
// how many friends are fully paid. Never who owes the most.
import { Card } from "@/components/ui/app-screen";
import { NumberTicker } from "@/components/ui/number-ticker";
import { formatPkr } from "@/lib/money/format";
import type { PhoneState } from "./phone-state";

export function GroupProgress({ totals, paidCount, friendCount }: { totals: PhoneState["totals"]; paidCount: number; friendCount: number }) {
  const percent = Math.round(totals.progress * 100);
  return (
    <Card label="The group so far" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-headline">The group so far</h2>
        <span className="money text-subhead font-semibold text-accent-text">{percent}%</span>
      </div>
      <p className="money text-title2 font-bold">
        Rs <NumberTicker value={totals.collectedPkr} /> <span className="text-subhead font-normal text-muted">of Rs {formatPkr(totals.totalPkr)}</span>
      </p>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Share of the trip paid" className="h-2 overflow-hidden rounded-full bg-fill">
        <div className="h-full origin-left rounded-full bg-accent transition-transform duration-base ease-out" style={{ transform: `scaleX(${totals.progress})` }} />
      </div>
      <p className="text-footnote text-muted">
        {paidCount} of {friendCount} {friendCount === 1 ? "friend" : "friends"} fully paid · Rs {formatPkr(totals.stillOwedPkr)} to go
      </p>
    </Card>
  );
}
