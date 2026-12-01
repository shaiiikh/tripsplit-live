// Trip tab: one row per cost category (transport, hotel, food) with a round tinted icon,
// the amount, its share of the total and a thin bar. Same icons as the projector's donut.
import { GroupList, GroupRow } from "@/components/ui/states";
import { formatPkr } from "@/lib/money/format";
import { categories } from "@/features/room/categories";
import type { PhoneState } from "./phone-state";

export function TripTab({ room, totalPkr }: { room: PhoneState["room"]; totalPkr: number }) {
  const amounts = { transport: room.transportPkr, hotel: room.hotelPkr, food: room.foodPkr };
  return (
    <GroupList title="Where the money goes" footer={`Total Rs ${formatPkr(totalPkr)} for the whole group.`}>
      {categories.map(({ key, label, icon: Icon, text, bg }) => {
        const amount = amounts[key];
        const share = totalPkr > 0 ? amount / totalPkr : 0;
        return (
          <GroupRow key={key}>
            <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-surface2 ${text}`}>
              <Icon aria-hidden className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-body">{label}</span>
                <span className="money whitespace-nowrap text-body">Rs {formatPkr(amount)}</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-fill" aria-hidden>
                  <div className={`h-full origin-left rounded-full ${bg}`} style={{ transform: `scaleX(${share})` }} />
                </div>
                <span className="money w-10 text-right text-footnote text-muted">{Math.round(share * 100)}%</span>
              </div>
            </div>
          </GroupRow>
        );
      })}
    </GroupList>
  );
}
