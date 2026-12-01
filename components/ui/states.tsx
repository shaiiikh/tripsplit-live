// Building blocks for every designed state: skeletons, status chips, banners, empty and
// error panels, and the inset grouped list. No screen ever shows a blank area or a raw error.
import type { ReactNode } from "react";
import { Check, CircleAlert, Clock, Contrast } from "lucide-react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-sm", className)} />;
}

export type PaymentStatus = "paid" | "partly" | "owes";

// Capsules at least 28 px tall with 15 px semibold text and an icon, so status reads from
// the back of a lab and never depends on colour alone.
const statusStyle: Record<PaymentStatus, { label: string; icon: typeof Check; className: string }> = {
  paid: { label: "Paid", icon: Check, className: "bg-success-soft text-success-text" },
  partly: { label: "Partly paid", icon: Contrast, className: "bg-warning-soft text-warning-text" },
  owes: { label: "Owes", icon: Clock, className: "bg-danger-soft text-danger-text" },
};

export function StatusChip({ status, className }: { status: PaymentStatus; className?: string }) {
  const { label, icon: Icon, className: tone } = statusStyle[status];
  return (
    <span className={cn("inline-flex min-h-[1.75rem] shrink-0 items-center gap-1 rounded-full px-3 text-subhead font-semibold", tone, className)}>
      <Icon aria-hidden className="size-4" strokeWidth={2.5} />
      {label}
    </span>
  );
}

export function Banner({ tone = "neutral", children }: { tone?: "neutral" | "danger"; children: ReactNode }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fade-in flex items-center gap-2 rounded-card px-4 py-3 text-subhead",
        tone === "danger" ? "bg-danger-soft text-danger-text" : "bg-surface text-text",
      )}
    >
      {tone === "danger" && <CircleAlert aria-hidden className="size-5 shrink-0" />}
      {children}
    </div>
  );
}

/** Inset grouped list (Settings style): a rounded card with hairlines between rows. */
export function GroupList({ title, footer, children, className }: { title?: string; footer?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-2", className)}>
      {title && <h2 className="px-1 text-headline">{title}</h2>}
      <ul className="group-list overflow-hidden rounded-card bg-surface shadow-card">{children}</ul>
      {footer && <p className="px-4 text-footnote text-muted">{footer}</p>}
    </section>
  );
}

export function GroupRow({ children, className }: { children: ReactNode; className?: string }) {
  return <li className={cn("flex min-h-tap items-center gap-3 px-4 py-3", className)}>{children}</li>;
}

type PanelProps = { title: string; body?: string; action?: ReactNode; className?: string };

export function EmptyState({ title, body, action, className }: PanelProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-card bg-surface px-6 py-8 text-center shadow-card", className)}>
      <p className="text-headline">{title}</p>
      {body && <p className="max-w-sm text-subhead text-muted">{body}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title, body, action, className }: PanelProps) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-2 rounded-card bg-surface px-6 py-8 text-center shadow-card", className)}>
      <CircleAlert aria-hidden className="size-8 text-danger-text" />
      <p className="text-headline">{title}</p>
      {body && <p className="max-w-sm text-subhead text-muted">{body}</p>}
      {action}
    </div>
  );
}

/** Bottom action bar in Liquid Glass, pinned above the home indicator. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="glass pb-safe px-screen fixed inset-x-0 bottom-0 z-10 pt-3">
      <div className="mx-auto flex max-w-xl flex-col gap-2">{children}</div>
    </div>
  );
}
