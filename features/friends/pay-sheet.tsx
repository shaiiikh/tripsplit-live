"use client";
// "Mark as paid" bottom sheet: the amount and a payment method, chosen from a grid of
// chips with generic icons (labels only; no money moves and no account details are
// asked for). The payment goes into the outbox first, then to the server. A temporary
// failure keeps it in the outbox for a background retry; a final answer clears it.
import { useEffect, useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Banner } from "@/components/ui/states";
import { parseAmount, amountErrorMessage, MAX_PAYMENT_PKR } from "@/lib/money/amount";
import { formatPkr } from "@/lib/money/format";
import { PAYMENT_METHODS, paymentMethodIcon, paymentMethodLabel, type PaymentMethod } from "@/features/room/labels";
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
      setAmount(pending?.amount ?? (suggested > 0 ? String(suggested) : ""));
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
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!sending) void save();
        }}
      >
        <FieldGroup footer={<p className="px-4 text-footnote text-muted">Up to Rs {formatPkr(MAX_PAYMENT_PKR)} per payment.</p>}>
          <Field
            label="Amount (Rs)"
            inputMode="numeric"
            enterKeyHint="done"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={error}
            placeholder="5,000"
          />
        </FieldGroup>
        <fieldset className="flex flex-col gap-2">
          <legend className="px-4 pb-2 text-footnote uppercase text-muted">Paid with</legend>
          <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {PAYMENT_METHODS.map((m) => {
              const Icon = paymentMethodIcon[m];
              const selected = method === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMethod(m)}
                  className={cn(
                    "flex min-h-[4rem] flex-col items-center justify-center gap-1 rounded-button px-2 text-footnote font-semibold transition-transform duration-press active:scale-95",
                    selected ? "bg-accent text-on-accent" : "bg-surface text-text",
                  )}
                >
                  <Icon aria-hidden className="size-5" />
                  {paymentMethodLabel[m]}
                </button>
              );
            })}
          </div>
        </fieldset>
        <p className="px-4 text-footnote text-muted">A label only. No money moves, and we never ask for account or phone numbers.</p>
        {queued && <Banner>Saved on this phone. It will be sent as soon as the connection is back.</Banner>}
        <Button type="submit" capsule busy={sending} busyLabel="Saving…" className="sm:w-full">
          Save payment
        </Button>
      </form>
    </BottomSheet>
  );
}
