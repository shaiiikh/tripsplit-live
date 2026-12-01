// Round avatar: the friend's chosen emoji on a soft colour picked from their name, so the
// same person always gets the same colour on every screen.
import { cn } from "@/lib/utils";

const backgrounds = ["bg-avatar0", "bg-avatar1", "bg-avatar2", "bg-avatar3"];

function pick(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return backgrounds[hash % backgrounds.length];
}

export function Avatar({ name, emoji, size = "md" }: { name: string; emoji: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        size === "lg" ? "size-14 text-title1" : "size-10 text-title3",
        pick(name),
      )}
    >
      {emoji}
    </span>
  );
}
