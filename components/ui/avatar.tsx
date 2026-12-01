// Round avatar: the friend's chosen emoji (Fluent 3D image) on a soft colour picked from
// their name, so the same person always gets the same colour on every screen.
import { cn } from "@/lib/utils";
import { EmojiImage } from "./emoji-image";

const backgrounds = ["bg-avatar0", "bg-avatar1", "bg-avatar2", "bg-avatar3"];

function pick(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return backgrounds[hash % backgrounds.length];
}

const sizes = {
  sm: "size-8 text-headline [&_img]:size-5",
  md: "size-11 text-title3 [&_img]:size-7",
  lg: "size-16 text-title1 [&_img]:size-10",
};

export function Avatar({ name, emoji, size = "md" }: { name: string; emoji: string; size?: keyof typeof sizes }) {
  return (
    <span aria-hidden className={cn("inline-flex shrink-0 items-center justify-center rounded-full", sizes[size], pick(name))}>
      <EmojiImage emoji={emoji} />
    </span>
  );
}
