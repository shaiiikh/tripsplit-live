// The AI trip plan as cards: one per day with a title, a short plan and the cost per
// person. Model output is rendered as plain text only (React escapes it), never as HTML.
import type { PlanOutput } from "@/prompts/plan.v1";
import { formatPkr } from "@/lib/money/format";

export function PlanCards({ plan, large = false }: { plan: PlanOutput; large?: boolean }) {
  const total = plan.days.reduce((sum, d) => sum + d.cost_per_person_pkr, 0);
  return (
    <section aria-label="AI trip plan" className="flex flex-col gap-3">
      <ol className={large ? "grid grid-cols-3 gap-3" : "flex flex-col gap-3"}>
        {plan.days.map((d) => (
          <li key={`${d.day}-${d.title}`} className="flex flex-col gap-2 rounded-card bg-surface p-4">
            <p className="text-footnote font-semibold uppercase text-muted">Day {d.day}</p>
            <p className={large ? "text-title3 font-semibold" : "text-headline"}>{d.title}</p>
            <p className={large ? "text-body" : "text-subhead"}>{d.plan}</p>
            <p className="money mt-auto text-subhead text-muted">Rs {formatPkr(d.cost_per_person_pkr)} per person</p>
          </li>
        ))}
      </ol>
      <p className="money px-4 text-footnote text-muted">About Rs {formatPkr(total)} per person in total. Written by AI; check prices before booking.</p>
    </section>
  );
}
