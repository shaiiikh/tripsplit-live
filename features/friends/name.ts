// Name rules without zod, so the phone checks a name instantly without downloading the
// validation library. The server runs the same rules again through zod (schemas.ts).

// 24 emoji to pick from. A fixed list means no free text sneaks in through the emoji.
export const EMOJIS = [
  "🏔️", "🚙", "🎒", "🍎", "☕", "📸", "🎧", "⚽", "🏏", "🌸", "🐐", "🦅",
  "🍉", "🍕", "🌙", "⭐", "🔥", "🌈", "🎸", "📚", "🧭", "⛺", "🚲", "🛶",
] as const;

// Invisible "format" characters (zero-width, direction marks, tag characters) are removed,
// and stacks of combining marks are cut to two, so hidden text cannot ride inside a name.
const INVISIBLE = /\p{Cf}/gu;
const MARK_STACKS = /(\p{M}{2})\p{M}+/gu;
const MAX_CODE_POINTS = 40;
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** NFKC (full-width and look-alike digits become plain ones), no invisible characters, single spaces. */
export function normalizeName(raw: string) {
  return raw.normalize("NFKC").replace(INVISIBLE, "").replace(MARK_STACKS, "$1").replace(/\s+/g, " ").trim();
}

/** Length as a person sees it: one emoji or one Urdu letter counts as one. */
export function visibleLength(text: string) {
  return [...segmenter.segment(text)].length;
}

/** Returns a friendly problem with the name, or null when it is fine. */
export function nameProblem(raw: string): string | null {
  const name = normalizeName(raw);
  if (name.length === 0) return "Enter your first name.";
  if (visibleLength(name) > 20 || [...name].length > MAX_CODE_POINTS) return "Up to 20 characters.";
  if (/[<>{}]/.test(name)) return "Letters, spaces and emoji only.";
  if (/[0-9٠-٩۰-۹]{5,}|@/.test(name)) return "Use your first name only, no numbers or emails.";
  return null;
}
