"use client";
// Host sign-in as an iPhone-style passcode screen: six dots that fill as you type, a round
// number pad (with letters, like iOS), and no button: the sixth digit signs in. A wrong
// passcode shakes the dots and clears them; the message goes as soon as you type again.
// The laptop keyboard works too (digits and Backspace). The server checks the PIN and
// rate limits attempts; a wrong PIN never reveals anything else.
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Delete, LoaderCircle } from "lucide-react";
import { AppScreen } from "@/components/ui/app-screen";
import { BrandMark } from "@/components/ui/brand";
import { logInHost, type ActionResult } from "@/features/room/host-actions";
import { cn } from "@/lib/utils";

/** The host passcode is exactly six digits (HOST_PIN in Vercel and .env.local). */
const PIN_LENGTH = 6;
const KEYS: [string, string][] = [
  ["1", ""],
  ["2", "ABC"],
  ["3", "DEF"],
  ["4", "GHI"],
  ["5", "JKL"],
  ["6", "MNO"],
  ["7", "PQRS"],
  ["8", "TUV"],
  ["9", "WXYZ"],
];

function Key({ digit, letters, disabled, onPress }: { digit: string; letters?: string; disabled: boolean; onPress: (d: string) => void }) {
  return (
    <button
      type="button"
      aria-label={digit}
      disabled={disabled}
      onClick={() => onPress(digit)}
      className="press flex size-[4.5rem] flex-col items-center justify-center rounded-full bg-surface text-text shadow-card disabled:opacity-60"
    >
      <span className="text-title1 font-normal leading-none">{digit}</span>
      {letters !== undefined && <span className="h-3 text-[0.625rem] font-semibold tracking-[0.18em] text-muted">{letters}</span>}
    </button>
  );
}

export function PinForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(logInHost, null);
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(0);
  const [showError, setShowError] = useState(false);
  // The latest digits, readable from the keyboard listener without re-subscribing.
  const pinRef = useRef("");
  const error = state && !state.ok ? state.error : null;
  const busy = pending || pin.length === PIN_LENGTH;

  const update = (next: string) => {
    pinRef.current = next;
    setPin(next);
  };

  // A wrong passcode clears the dots and shakes them, like iOS.
  useEffect(() => {
    if (state && !state.ok) {
      update("");
      setShowError(true);
      setShake((n) => n + 1);
    }
  }, [state]);

  // The sixth digit signs in, exactly once; there is no button to press early.
  const press = (d: string) => {
    const current = pinRef.current;
    if (current.length >= PIN_LENGTH) return;
    setShowError(false);
    const next = current + d;
    update(next);
    if (next.length === PIN_LENGTH) {
      const form = new FormData();
      form.set("pin", next);
      startTransition(() => action(form));
    }
  };
  const back = () => {
    if (pinRef.current.length < PIN_LENGTH) update(pinRef.current.slice(0, -1));
  };

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^\d$/.test(event.key)) press(event.key);
      else if (event.key === "Backspace") back();
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <AppScreen className="items-center justify-center gap-6">
      <div className="flex w-full flex-col items-center gap-6">
        <BrandMark className="size-14" />
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-title2 font-bold">Host sign in</h1>
          <p className="text-subhead text-muted">Enter your 6-digit host passcode</p>
        </div>

        <div key={shake} className={cn("flex h-4 items-center gap-4", shake > 0 && "shake")} role="status" aria-label={`${pin.length} of ${PIN_LENGTH} digits entered`}>
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <span key={i} className={cn("size-3.5 rounded-full border-2 border-text transition-colors duration-fast", i < pin.length ? "bg-text" : "bg-transparent")} />
          ))}
        </div>
        <p role="alert" className="flex min-h-5 items-center gap-2 text-footnote font-semibold text-danger-text">
          {pending ? (
            <span className="flex items-center gap-2 text-muted">
              <LoaderCircle aria-hidden className="spinner size-4" />
              Checking…
            </span>
          ) : showError && error ? (
            error
          ) : null}
        </p>

        <div className="grid grid-cols-3 gap-x-6 gap-y-4">
          {KEYS.map(([digit, letters]) => (
            <Key key={digit} digit={digit} letters={letters} disabled={busy} onPress={press} />
          ))}
          <span aria-hidden />
          <Key digit="0" disabled={busy} onPress={press} />
          <button type="button" aria-label="Delete" onClick={back} disabled={pin.length === 0 || busy} className="press flex size-[4.5rem] items-center justify-center rounded-full text-text disabled:text-faint">
            <Delete aria-hidden className="size-7" />
          </button>
        </div>
      </div>
    </AppScreen>
  );
}
