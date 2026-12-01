// Fun facts for the projector: positive facts only (fastest to join, first to pay, most
// generous). It never shows who owes the most; that would shame students in front of
// their class. Facts appear only once they are true.
import { HandCoins, Trophy, Zap } from "lucide-react";
import type { FunFacts as Facts } from "./host-snapshot";

export function FunFacts({ facts }: { facts: Facts }) {
  const items = [
    { label: "Fastest to join", name: facts.fastestToJoin, icon: Zap },
    { label: "First to pay", name: facts.firstToPay, icon: Trophy },
    { label: "Most generous", name: facts.mostGenerous, icon: HandCoins },
  ].filter((item) => item.name);

  if (items.length === 0) return null;
  return (
    <ul aria-label="Fun facts" className="grid grid-cols-3 gap-3">
      {items.map(({ label, name, icon: Icon }) => (
        <li key={label} className="flex min-w-0 items-center gap-3 rounded-card bg-surface px-4 py-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-text">
            <Icon aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-footnote text-muted">{label}</p>
            <p className="truncate text-headline">{name}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
