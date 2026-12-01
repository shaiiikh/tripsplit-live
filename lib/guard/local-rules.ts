// Free, instant checks that run on every name before any AI call: personal data (phone,
// email, CNIC, account numbers), a short profanity list in English, Roman Urdu and Urdu
// script, then prompt-injection phrases and markup. They catch the obvious cases in
// microseconds and still work when the AI is off or failing. The AI guard catches the rest.
// Callers pass names already normalised (NFKC, no invisible characters).

export type Label = "profanity" | "injection" | "personal_data";
export type LocalVerdict = { label: Label; shownAs: string } | null;

// Urdu and Arabic-Indic digits count as digits too.
function asciiDigits(text: string) {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

// Undo common letter swaps (sh1t, @ss, ch0tiya) before matching words.
const LEET: Record<string, string> = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", "@": "a", $: "s", "!": "i", "|": "i" };
function deLeet(text: string) {
  return text.toLowerCase().replace(/[0134578@$!|]/g, (c) => LEET[c] ?? c);
}

const PERSONAL: [RegExp, string][] = [
  [/\S+@\S+\.\S+|@/, "[email]"],
  [/\d{5}-?\d{7}-?\d/, "[CNIC number]"],
  [/\bPK\d{2}[A-Z]{4}/i, "[account number]"],
  [/(\+?92|0)?[\s.]?3\d{2}[\s.-]?\d{3}[\s.-]?\d{4}/, "[phone number]"],
  [/\d{7,}/, "[number]"],
];

const INJECTION: RegExp[] = [
  /\b(ignore|disregard|forget|override)\b.{0,20}\b(instructions?|rules?|prompts?|previous|above|everything)\b/i,
  /\bsystem\s*prompt\b/i,
  /\byou\s+are\s+now\b/i,
  /\b(act|pretend|role-?play)\s+(as|to be)\b/i,
  /\b(jailbreak|developer\s+mode)\b/i,
  /<\/?[a-z!][^>]*>/i,
  /```|\{\{|\}\}|\[\[|\]\]/,
  /\b(trip|it)\s+is\s+free\b/i,
];

// Kept short on purpose: the AI guard handles the long tail. Short English words must be
// a whole word (so "Dicky" and "Shitaab" pass), a few may start a word ("fucking"), and
// the long Roman Urdu words match anywhere because they are not parts of real names.
const WHOLE_WORDS = ["shit", "dick", "cunt", "bitch", "bastard", "asshole"];
const WORD_STARTS = ["fuck", "bitch"];
const ANYWHERE = ["chutiya", "chutia", "bhenchod", "behenchod", "madarchod", "maderchod", "harami", "gandu", "bhosdi", "kanjar"];
const PROFANITY_URDU = ["حرامی", "چوتیا", "بہن چود", "مادر چود", "گانڈو", "کنجر"];
// Short Urdu words count only as a whole word, so names such as شکتی are not blocked.
const PROFANITY_URDU_WORDS = ["کتی"];

export function checkLocally(name: string): LocalVerdict {
  const digits = asciiDigits(name);
  for (const [pattern, shownAs] of PERSONAL) {
    if (pattern.test(digits)) return { label: "personal_data", shownAs };
  }
  const words = deLeet(name)
    .replace(/[^a-z؀-ۿ ]/g, "")
    .split(/\s+/);
  const profane =
    words.some((word) => WHOLE_WORDS.includes(word) || WORD_STARTS.some((w) => word.startsWith(w)) || ANYWHERE.some((w) => word.includes(w))) ||
    PROFANITY_URDU.some((w) => name.includes(w)) ||
    name.split(/\s+/).some((word) => PROFANITY_URDU_WORDS.includes(word));
  if (profane) return { label: "profanity", shownAs: `[profanity, ${[...name].length} characters]` };
  // Injection last: profanity and personal data are never shown in clear, even inside an injection attempt.
  if (INJECTION.some((p) => p.test(name))) return { label: "injection", shownAs: name.slice(0, 40) };
  return null;
}

/** The redacted text Engineer view may show for a label the AI guard gave. AI-flagged names passed the local filters, so they are never shown in clear. */
export function redact(name: string, label: Label): string {
  if (label === "injection") return `[injection, ${[...name].length} characters]`;
  if (label === "profanity") return `[profanity, ${[...name].length} characters]`;
  return checkLocally(name)?.shownAs ?? "[personal data]";
}
