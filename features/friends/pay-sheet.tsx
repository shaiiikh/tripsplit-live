"use client";
// "Mark as paid" bottom sheet: a big amount, prefilled with what is still owed (capped at
// the per-payment limit), and a grid of payment methods with their logos (labels only; no
// money moves and no account details are asked for). The payment goes into the outbox
// first, then to the server; a temporary failure keeps it there for a background retry.
import { useEffect, useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/states";
import { parseAmount, amountErrorMessage, MAX_PAYMENT_PKR } from "@/lib/money/amount";
import { formatPkr } from "@/lib/money/format";
import { PAYMENT_METHODS, paymentMethodLabel, type PaymentMethod } from "@/features/room/labels";
import { MethodTile } from "@/features/room/method-tile";
import { cn } from "@/lib/utils";
import { markPaid } from "./actions";
import { clearOutbox, putOutbox, readOutbox } from "./outbox";

type Props = { code: string; open: boolean; suggested: number; onClose: () => void; onSaved: () => void };

export function PaySheet({ code, open, suggested, onClose, onSaved }: Props) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("jazzcash");
  const [error, setError] = useState<string | null>(null);
  const [queued, setQueued] = useState(false);
  const [sending, setSending] = useState(false);
  const wasOpen = useRef(false);

  // Fill the form only when the sheet opens, so a live update never wipes what you type.
  useEffect(() => {
    if (open && !wasOpen.current) {
      const pending = readOutbox(code);
      setAmount(pending?.amount ?? (suggested > 0 ? String(Math.min(suggested, MAX_PAYMENT_PKR)) : ""));
      if (pending && (PAYMENT_METHODS as readonly string[]).includes(pending.method)) setMethod(pending.method as PaymentMethod);
      setError(null);
      setQueued(false);
    }
    wasOpen.current = open;
  }, [open, code, suggested]);

  async function save() {
    const parsed = parseAmount(amount);
    if (!parsed.ok) {
      setError(amountErrorMessage[parsed.error]);
      return;
    }
    setSending(true);
    const entry = putOutbox(code, amount, method);
    const result = await markPaid({ code, amount, method, idempotencyKey: entry.key }).catch(() => null);
    setSending(false);
    if (result?.ok) {
      clearOutbox(code, entry.key);
      onSaved();
      onClose();
    } else if (result && !result.retry) {
      clearOutbox(code, entry.key);
      setError(result.error);
    } else {
      setQueued(true);
      onSaved();
    }
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Mark as paid">
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!sending) void save();
        }}
      >
        <div className="flex flex-col items-center gap-1 rounded-card bg-surface px-4 py-5 shadow-card">
          <label htmlFor="pay-amount" className="text-subhead font-semibold text-muted">
            How much did you pay?
          </label>
          <div className="flex items-baseline justify-center gap-2">
            <span className="money text-title2 font-semibold text-muted">Rs</span>
            <input
              id="pay-amount"
              inputMode="numeric"
              enterKeyHint="done"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="5,000"
              aria-invalid={Boolean(error)}
              aria-describedby="pay-amount-note"
              className="money w-full min-w-0 max-w-[12ch] bg-transparent text-center text-[2.75rem] font-bold leading-tight text-text placeholder:text-faint focus:outline-none"
            />
          </div>
          <p id="pay-amount-note" role={error ? "alert" : undefined} className={cn("text-footnote", error ? "font-semibold text-danger-text" : "text-muted")}>
            {error ?? `Up to Rs ${formatPkr(MAX_PAYMENT_PKR)} per payment.`}
          </p>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 pb-2 text-headline">Paid with</legend>
          <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {PAYMENT_METHODS.map((m) => {
              const selected = method === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMethod(m)}
                  className={cn(
                    "flex min-h-[5.5rem] flex-col items-center justify-center gap-2 rounded-card bg-surface px-1 text-footnote font-semibold shadow-card transition-transform duration-press active:scale-95",
                    selected ? "text-accent-text outline outline-2 outline-accent" : "text-text",
                  )}
                >
                  <MethodTile method={m} />
                  {paymentMethodLabel[m]}
                </button>
              );
            })}
          </div>
        </fieldset>
        <p className="px-1 text-footnote text-muted">A label only. No money moves, and we never ask for account or phone numbers.</p>
        {queued && <Banner>Saved on this phone. It will be sent as soon as the connection is back.</Banner>}
        <Button type="submit" capsule busy={sending} busyLabel="Saving…" className="sm:w-full">
          Save payment
        </Button>
      </form>
    </BottomSheet>
  );
}
