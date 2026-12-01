// Reads an amount typed or pasted on a phone and turns it into whole rupees, or explains
// why it cannot. The same function runs in the browser (instant feedback) and on the
// server (the real check), so both always agree.

export const MIN_PAYMENT_PKR = 1;
export const MAX_PAYMENT_PKR = 100_000;

export type AmountError = "empty" | "not_a_number" | "decimal" | "negative" | "too_small" | "too_large";
export type AmountResult = { ok: true; value: number } | { ok: false; error: AmountError };

export const amountErrorMessage: Record<AmountError, string> = {
  empty: "Enter an amount.",
  not_a_number: "Use digits only, like 5000 or 5,000.",
  decimal: "Whole rupees only, no paisa.",
  negative: "The amount can't be negative.",
  too_small: "The amount must be at least Rs 1.",
  too_large: "That's over Rs 100,000. Enter one payment at a time.",
};

// Invisible characters that ride along when text is copied from WhatsApp or Urdu
// keyboards: soft hyphen, Arabic letter mark, zero-width and direction marks.
const INVISIBLE = /[­؜​-‏‪-‮⁦-⁩﻿]/g;

// Arabic-Indic (٠-٩) and Urdu/Persian (۰-۹) digits become 0-9; the Arabic decimal
// separator (٫) becomes "." and the Arabic commas (، ٬) become ",".
function toAsciiNumber(text: string) {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ".")
    .replace(/[،٬]/g, ",");
}

// 5,000 / 50,000 / 500,000 (thousands) or 1,00,000 / 10,00,000 (lakh grouping).
const GROUPED = /^\d{1,3}(,\d{3})+$|^\d{1,2}(,\d{2})*,\d{3}$/;

export function parseAmount(input: string, max = MAX_PAYMENT_PKR): AmountResult {
  let text = toAsciiNumber(input.normalize("NFKC").replace(INVISIBLE, ""))
    .trim()
    .replace(/^(rs\.?|pkr)\s*/i, "")
    .replace(/\s*(\/-|\/=)$/, "")
    .replace(/\s*(rs\.?|pkr)$/i, "")
    .trim();

  if (text === "") return { ok: false, error: "empty" };
  if (text.startsWith("-")) return { ok: false, error: "negative" };
  if (text.startsWith("+")) text = text.slice(1);

  // Up to two zero decimals ("1500.00") are whole rupees; "1.000" is not an amount.
  const zeroPaisa = /^([\d,]+)\.0{1,2}$/.exec(text);
  if (zeroPaisa) text = zeroPaisa[1];
  if (/^[\d,]*\.\d+$/.test(text)) return { ok: false, error: "decimal" };

  if (text.includes(",")) {
    if (!GROUPED.test(text)) return { ok: false, error: "not_a_number" };
    text = text.replace(/,/g, "");
  }
  if (!/^\d+$/.test(text)) return { ok: false, error: "not_a_number" };

  const digits = text.replace(/^0+(?=\d)/, "");
  if (digits.length > String(max).length) return { ok: false, error: "too_large" };
  const value = Number(digits);
  if (value > max) return { ok: false, error: "too_large" };
  if (value < MIN_PAYMENT_PKR) return { ok: false, error: "too_small" };
  return { ok: true, value };
}
