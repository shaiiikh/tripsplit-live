// Buttons in the iOS style: 50 px tall, 12 px corners (or a full capsule for the main
// action), full width on phones. Primary is a tint fill; secondary is a tinted fill with a
// tint label; destructive is red on a red tint; plain is a tint label. While sending it
// keeps full colour, shows a spinner and a short label, and ignores further taps.
import type { ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "destructive" | "plain";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent",
  secondary: "bg-accent-soft text-accent-text",
  destructive: "bg-danger-soft text-danger-text",
  plain: "bg-transparent text-accent-text",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  capsule?: boolean;
  /** Full width on phones, natural width from 640 px up (the iOS default; pass false for inline buttons). */
  block?: boolean;
  busy?: boolean;
  busyLabel?: string;
};

export function Button({
  variant = "primary",
  capsule = false,
  block = true,
  busy = false,
  busyLabel = "Sending…",
  disabled,
  className,
  children,
  type = "button",
  onClick,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={busy ? (event) => event.preventDefault() : onClick}
      className={cn(
        "inline-flex min-h-button min-w-tap select-none items-center justify-center gap-2 px-5 text-headline",
        "transition-transform duration-press ease-out active:scale-[0.97] aria-busy:active:scale-100",
        "disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100",
        capsule ? "rounded-full" : "rounded-button",
        block && "w-full sm:w-auto",
        variants[variant],
        className,
      )}
      {...props}
    >
      {busy ? (
        <>
          <LoaderCircle aria-hidden className="spinner size-5" />
          <span>{busyLabel}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
