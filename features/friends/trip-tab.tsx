// Trip tab: where the money goes, one row per cost category with its icon in a tinted
// square, the amount and its share of the total, then the AI trip plan once the host
// has made one.
import { IconTile } from "@/components/ui/icon-tile";
import { EmptyState, GroupList, GroupRow } from "@/components/ui/states";
import { formatPkr } from "@/lib/money/format";
import { categories } from "@/features/room/categories";
import { PlanCards } from "@/features/ai-plan/plan-cards";
import type { PhoneState } from "./phone-state";

export function TripTab({ room, totalPkr, plan }: { room: PhoneState["room"]; totalPkr: number; plan: PhoneState["plan"] }) {
  const amounts = { transport: room.transportPkr, hotel: room.hotelPkr, food: room.foodPkr };
  return (
    <>
      <GroupList title="Where the money goes" footer={`Rs ${formatPkr(totalPkr)} for the whole group.`}>
        {categories.map(({ key, label, icon: Icon, bg }) => {
          const amount = amounts[key];
          const share = totalPkr > 0 ? amount / totalPkr : 0;
          return (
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
          );
        })}
      </GroupList>
      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-headline">Trip plan</h2>
        {plan ? <PlanCards plan={plan} /> : <EmptyState title="🗺️ No plan yet" body="When the host asks the AI to plan the trip, the days appear here." />}
      </section>
    </>
  );
}
