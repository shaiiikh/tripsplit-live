// The AI trip plan as a day-by-day timeline: a numbered tile, the day's title, a short
// plan and the cost per person. Model output is rendered as plain text only (React
// escapes it), never as HTML.
import type { PlanOutput } from "@/prompts/plan.v1";
import { formatPkr } from "@/lib/money/format";

export function PlanCards({ plan }: { plan: PlanOutput }) {
  const total = plan.days.reduce((sum, d) => sum + d.cost_per_person_pkr, 0);
  return (
    <section aria-label="AI trip plan" className="flex flex-col gap-3">
      <ol className="flex flex-col gap-3">
        {plan.days.map((d) => (
          <li key={`${d.day}-${d.title}`} className="flex gap-4 rounded-card bg-surface p-4 shadow-card">
            <span aria-hidden className="money inline-flex size-10 shrink-0 items-center justify-center rounded-[0.625rem] bg-accent-soft text-headline text-accent-text">
              {d.day}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-footnote font-semibold uppercase text-muted">Day {d.day}</p>
              <p className="text-headline">{d.title}</p>
              <p className="text-subhead">{d.plan}</p>
              <p className="money pt-1 text-footnote font-semibold text-accent-text">Rs {formatPkr(d.cost_per_person_pkr)} per person</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="money px-1 text-footnote text-muted">About Rs {formatPkr(total)} per person in total. Written by AI; check prices before booking.</p>
    </section>
  );
}
