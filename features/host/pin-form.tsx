"use client";
// Host sign-in as an iPhone-style passcode screen: dots that fill as you type, a round
// number pad (with letters, like iOS), and a shake on a wrong passcode. The laptop
// keyboard works too (digits, Backspace, Enter). The server checks the PIN and rate
// limits attempts; a wrong PIN never reveals anything else.
import { useActionState, useEffect, useRef, useState } from "react";
import { Delete } from "lucide-react";
import { AppScreen } from "@/components/ui/app-screen";
import { BrandMark } from "@/components/ui/brand";
import { Button } from "@/components/ui/button";
import { logInHost, type ActionResult } from "@/features/room/host-actions";
import { cn } from "@/lib/utils";

const MAX_DIGITS = 20;
const MIN_DIGITS = 4;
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

function Key({ digit, letters, onPress }: { digit: string; letters?: string; onPress: (d: string) => void }) {
  return (
    <button
      type="button"
      aria-label={digit}
      onClick={() => onPress(digit)}
      className="press flex size-[4.5rem] flex-col items-center justify-center rounded-full bg-surface text-text shadow-card"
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
  const formRef = useRef<HTMLFormElement>(null);
  const error = state && !state.ok ? state.error : null;

  // A wrong passcode clears the dots and shakes them, like iOS.
  useEffect(() => {
    if (state && !state.ok) {
      setPin("");
      setShake((n) => n + 1);
    }
  }, [state]);

  const press = (d: string) => setPin((p) => (p.length < MAX_DIGITS ? p + d : p));
  const back = () => setPin((p) => p.slice(0, -1));
  const canSubmit = pin.length >= MIN_DIGITS && !pending;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^\d$/.test(event.key)) press(event.key);
      else if (event.key === "Backspace") back();
      else if (event.key === "Enter" && canSubmit) formRef.current?.requestSubmit();
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canSubmit]);

  const slots = Math.max(6, pin.length);

  return (
    <AppScreen className="items-center justify-center gap-6">
      <form ref={formRef} action={action} className="flex w-full flex-col items-center gap-6">
        <input type="hidden" name="pin" value={pin} />
        <BrandMark className="size-14" />
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-title2 font-bold">Host sign in</h1>
          <p className="text-subhead text-muted">Enter your host passcode</p>
        </div>

        <div key={shake} className={cn("flex h-4 items-center gap-3", shake > 0 && "shake")} role="status" aria-label={`${pin.length} digits entered`}>
          {Array.from({ length: slots }, (_, i) => (
            <span key={i} className={cn("size-3.5 rounded-full border-2 border-text transition-colors duration-fast", i < pin.length ? "bg-text" : "bg-transparent")} />
          ))}
        </div>
        <p role="alert" className="min-h-5 text-footnote font-semibold text-danger-text">
          {error ?? ""}
        </p>

        <div className="grid grid-cols-3 gap-x-6 gap-y-4">
          {KEYS.map(([digit, letters]) => (
            <Key key={digit} digit={digit} letters={letters} onPress={press} />
          ))}
          <span aria-hidden />
          <Key digit="0" onPress={press} />
          <button type="button" aria-label="Delete" onClick={back} disabled={pin.length === 0} className="press flex size-[4.5rem] items-center justify-center rounded-full text-text disabled:text-faint">
            <Delete aria-hidden className="size-7" />
          </button>
        </div>

        <Button type="submit" capsule disabled={!canSubmit} busy={pending} busyLabel="Checking…" className="w-full max-w-[16rem] sm:w-full">
          Sign in
        </Button>
      </form>
    </AppScreen>
  );
}
