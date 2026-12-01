// Button: at least 44px tall, scales down slightly on press so a tap feels heard, and
// shows a busy state that also blocks double taps.
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent",
  secondary: "bg-surface2 text-text",
  danger: "bg-danger text-on-danger",
  ghost: "bg-transparent text-accent-text",
};

const sizes: Record<Size, string> = {
  md: "min-h-tap px-4 text-base",
  lg: "min-h-[3.5rem] px-6 text-lg",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  busy?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  busy = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-md font-semibold",
        "transition-transform duration-press ease-out active:scale-[0.97]",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
