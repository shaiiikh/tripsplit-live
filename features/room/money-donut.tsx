// "Where the money goes" for the projector: a donut in three clearly different colours
// (green, blue, orange, matching the icons), with a legend underneath that repeats every
// amount and percentage in text on one line, so the chart never depends on colour alone.
import { formatPkr } from "@/lib/money/format";
import { categoryAmounts } from "./categories";
import type { PublicState } from "./schemas";

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function MoneyDonut({ state }: { state: PublicState }) {
  const parts = categoryAmounts(state);
  let offset = 0;

  return (
    <section aria-label="Where the money goes" className="flex flex-col gap-4 rounded-card bg-surface p-5">
      <h2 className="text-headline">Where the money goes</h2>
      <svg viewBox="0 0 100 100" className="mx-auto size-36 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="14" className="stroke-fill" />
        {parts.map((p) => {
          const length = p.share * CIRCUMFERENCE;
          const circle = (
            <circle
              key={p.key}
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="14"
              strokeDasharray={`${Math.max(0, length - 1.5)} ${CIRCUMFERENCE}`}
              strokeDashoffset={-offset}
              className={p.stroke}
            />
          );
          offset += length;
          return circle;
        })}
      </svg>
      <ul className="flex flex-col gap-3">
        {parts.map(({ key, label, icon: Icon, text, amount, share }) => (
          <li key={key} className="flex items-center gap-3">
            <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface2 ${text}`}>
              <Icon aria-hidden className="size-5" />
            </span>
            <span className="min-w-0 flex-1 text-body">{label}</span>
            <span className="money whitespace-nowrap text-body">Rs {formatPkr(amount)}</span>
            <span className="money w-10 shrink-0 text-right text-subhead text-muted">{Math.round(share * 100)}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
