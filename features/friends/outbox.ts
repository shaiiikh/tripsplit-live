"use client";
// The payment outbox: an unsent payment lives in localStorage until the server answers.
// Every tab of this browser shares it, so a second tab or a double tap reuses the same
// idempotency key, and a payment made just before a refresh, a closed tab or lost WiFi is
// sent again. The key is kept until the server answers, even if the amount is edited: if
// the first send did arrive, the server then reports a mismatch instead of counting twice.
// Storage can be unavailable (some in-app browsers): then the payment is simply sent once.

export type PendingPayment = { key: string; amount: string; method: string; savedAt: number };

const storageKey = (code: string) => `tsl-outbox-${code}`;

export function readOutbox(code: string): PendingPayment | null {
  try {
    const raw = localStorage.getItem(storageKey(code));
    return raw ? (JSON.parse(raw) as PendingPayment) : null;
  } catch {
    return null;
  }
}

export function putOutbox(code: string, amount: string, method: string): PendingPayment {
  const entry: PendingPayment = { key: readOutbox(code)?.key ?? crypto.randomUUID(), amount, method, savedAt: Date.now() };
  try {
    localStorage.setItem(storageKey(code), JSON.stringify(entry));
  } catch {
    // No storage: the payment is still sent once with this key.
  }
  return entry;
}

export function clearOutbox(code: string, key: string) {
  try {
    if (readOutbox(code)?.key === key) localStorage.removeItem(storageKey(code));
  } catch {
    // Nothing stored, nothing to clear.
  }
}
