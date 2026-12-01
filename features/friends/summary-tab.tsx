// Summary tab: the group's progress (collected and still owed) as a simple bar chart, and,
// once the host generates them, the AI trip plan cards.
import { EmptyState, GroupList, GroupRow } from "@/components/ui/states";
import { formatPkr } from "@/lib/money/format";
import type { PhoneState } from "./phone-state";
import { PlanCards } from "@/features/ai-plan/plan-cards";

export function SummaryTab({ totals, plan }: { totals: PhoneState["totals"]; plan: PhoneState["plan"] }) {
  const percent = Math.round(totals.progress * 100);
  return (
    <div className="flex flex-col gap-6">
      <GroupList title="The group so far">
        <GroupRow>
          <span className="flex-1 text-body">Collected</span>
          <span className="money text-body">Rs {formatPkr(totals.collectedPkr)}</span>
        </GroupRow>
        <GroupRow>
          <span className="flex-1 text-body">Still owed</span>
          <span className="money text-body">Rs {formatPkr(totals.stillOwedPkr)}</span>
        </GroupRow>
        <GroupRow className="flex-col items-stretch">
          <div className="flex justify-between text-subhead">
            <span>Trip paid</span>
            <span className="money">{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Share of the trip paid"
            className="h-2 overflow-hidden rounded-full bg-fill"
          >
            <div className="h-full origin-left rounded-full bg-accent" style={{ transform: `scaleX(${totals.progress})` }} />
          </div>
        </GroupRow>
      </GroupList>
      {plan ? <PlanCards plan={plan} /> : <EmptyState title="🗺️ No trip plan yet" body="When the host asks the AI to plan the trip, the days appear here." />}
    </div>
  );
}
