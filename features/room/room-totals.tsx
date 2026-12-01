"use client";
// The projector's trip header: destination, the big count-up numbers (total, collected,
// still owed, each person) and a large progress bar. Sized to read from the back row.
import { NumberTicker, formatPkr } from "@/components/ui/number-ticker";
import type { RoomMoney } from "@/lib/money/split";
import type { PublicState } from "./schemas";

function BigStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="text-subhead text-muted">{label}</p>
      <p className="text-title1 font-semibold">
        <span className="money">Rs </span>
        <NumberTicker value={value} />
      </p>
    </div>
  );
}

function savingText(value: RoomMoney["monthlyPerPersonUpTo"], months: number) {
  if (value === null) return "Waiting for friends";
  if (value === "due-now") return "Due now";
  return `Save up to Rs ${formatPkr(value)} a month for ${months} months`;
}

export function RoomTotals({ state, money, closed }: { state: PublicState; money: RoomMoney; closed: boolean }) {
  const percent = Math.round(money.progress * 100);
  const share = money.friends[0]?.sharePkr ?? 0;

  return (
    <section aria-label="Trip totals" className="flex flex-col gap-5 rounded-card bg-surface p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-title3 text-muted">
            {state.destination} · {state.days} days · {money.friends.length} friends{closed ? " · Room closed" : ""}
          </p>
          <p className="text-mega font-bold">
            <span className="money">Rs </span>
            <NumberTicker value={money.totalPkr} />
          </p>
        </div>
        <p className="money pb-2 text-title1 font-semibold">{percent}% paid</p>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="Share of the trip paid"
        className="h-5 overflow-hidden rounded-full bg-fill"
      >
        <div
          className="h-full origin-left rounded-full bg-accent transition-transform duration-base ease-out"
          style={{ transform: `scaleX(${money.progress})` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <BigStat label="Collected" value={money.collectedPkr} />
        <BigStat label="Still owed" value={money.stillOwedPkr} />
        <BigStat label="Each person" value={share} />
      </div>
      <p className="text-body text-muted">{savingText(money.monthlyPerPersonUpTo, state.months)}</p>
    </section>
  );
}
