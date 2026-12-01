"use client";
// iOS-style switch: green when on, grey when off. While the change is saving it shows the
// new position at once with a small spinner in the knob, and ignores more taps.
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function Switch({ checked, pending = false, label, onChange }: { checked: boolean; pending?: boolean; label: string; onChange: (next: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-busy={pending || undefined}
      onClick={() => {
        if (!pending) onChange(!checked);
      }}
      className={cn("press relative h-[1.9375rem] w-[3.1875rem] shrink-0 rounded-full transition-colors duration-fast", checked ? "bg-success" : "bg-fill")}
    >
      <span
        aria-hidden
        className={cn(
          "absolute left-0 top-[0.125rem] inline-flex size-[1.6875rem] items-center justify-center rounded-full bg-white shadow-card transition-transform duration-fast ease-out",
          checked ? "translate-x-[1.375rem]" : "translate-x-[0.125rem]",
        )}
      >
        {pending && <LoaderCircle className="spinner size-4 text-black/50" />}
      </span>
    </button>
  );
}
