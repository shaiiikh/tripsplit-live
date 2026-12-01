// The AI nudge for friends who still owe, in Roman Urdu and English. Shown on the
// projector only; it is never sent anywhere. Plain text only.
import type { NudgeOutput } from "@/prompts/nudge.v1";

export function NudgeCard({ nudge }: { nudge: NudgeOutput }) {
  return (
    <section aria-label="Friendly reminder" className="flex flex-col gap-4 rounded-card bg-surface p-6">
      <p lang="ur-Latn" className="text-title2 font-semibold">{nudge.roman_urdu}</p>
      <p className="text-title3 text-muted">{nudge.english}</p>
      <p className="text-footnote text-muted">Written by AI for the projector. Never sent to anyone.</p>
    </section>
  );
}
