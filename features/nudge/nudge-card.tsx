// The AI reminder for friends who still owe, in Roman Urdu and English. Shown on the
// host's screen only; it is never sent anywhere. Plain text only.
import { BellRing } from "lucide-react";
import type { NudgeOutput } from "@/prompts/nudge.v1";

export function NudgeCard({ nudge }: { nudge: NudgeOutput }) {
  return (
    <section aria-label="Friendly reminder" className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-card">
      <p className="flex items-center gap-2 text-footnote font-semibold uppercase text-accent-text">
        <BellRing aria-hidden className="size-4" />
        Friendly reminder
      </p>
      <p lang="ur-Latn" className="text-title3 font-semibold">{nudge.roman_urdu}</p>
      <p className="text-body text-muted">{nudge.english}</p>
      <p className="text-caption text-muted">Written by AI for this screen. Never sent to anyone.</p>
    </section>
  );
}
