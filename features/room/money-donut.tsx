// "Where the money goes" for the projector: a donut in three shades of the tint, with a
// legend that repeats every number in text, so the chart never depends on colour alone.
import { formatPkr } from "@/components/ui/number-ticker";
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
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 100 100" className="size-32 shrink-0 -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="14" className="stroke-fill" />
          {parts.map((p) => {
            const length = p.share * CIRCUMFERENCE;
            const dash = `${Math.max(0, length - 1)} ${CIRCUMFERENCE}`;
            const circle = (
              <circle
                key={p.key}
                cx="50"
                cy="50"
                r={RADIUS}
                fill="none"
                strokeWidth="14"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                className="stroke-accent"
                style={{ opacity: p.opacity }}
              />
            );
            offset += length;
            return circle;
          })}
        </svg>
        <ul className="flex min-w-0 flex-1 flex-col gap-3">
          {parts.map(({ key, label, icon: Icon, opacity, amount, share }) => (
            <li key={key} className="flex items-center gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-text">
                <Icon aria-hidden className="size-5" style={{ opacity: Math.max(opacity, 0.6) }} />
              </span>
              <span className="flex-1 text-body">{label}</span>
              <span className="money text-body">Rs {formatPkr(amount)}</span>
              <span className="money w-12 text-right text-subhead text-muted">{Math.round(share * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
