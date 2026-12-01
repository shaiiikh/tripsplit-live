// Name rules without zod, so the phone checks a name instantly without downloading the
// validation library. The server runs the same rules again through zod (schemas.ts).

// 24 emoji to pick from. A fixed list means no free text sneaks in through the emoji.
export const EMOJIS = [
  "🏔️", "🚙", "🎒", "🍎", "☕", "📸", "🎧", "⚽", "🏏", "🌸", "🐐", "🦅",
  "🍉", "🍕", "🌙", "⭐", "🔥", "🌈", "🎸", "📚", "🧭", "⛺", "🚲", "🛶",
] as const;

const ZERO_WIDTH = /[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Trims, collapses spaces and removes invisible characters. */
export function normalizeName(raw: string) {
  return raw.normalize("NFC").replace(ZERO_WIDTH, "").replace(/\s+/g, " ").trim();
}

/** Length as a person sees it: one emoji or one Urdu letter counts as one. */
export function visibleLength(text: string) {
  return [...segmenter.segment(text)].length;
}

/** Returns a friendly problem with the name, or null when it is fine. */
export function nameProblem(raw: string): string | null {
  const name = normalizeName(raw);
  if (name.length === 0) return "Enter your first name.";
  if (visibleLength(name) > 20) return "Up to 20 characters.";
  if (/[<>{}]/.test(name)) return "Letters, spaces and emoji only.";
  if (/[0-9٠-٩۰-۹]{5,}|@/.test(name)) return "Use your first name only, no numbers or emails.";
  return null;
}
