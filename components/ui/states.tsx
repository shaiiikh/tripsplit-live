// Small building blocks for every designed state: skeletons while loading, status chips,
// the offline or reconnecting banner, and empty and error panels. No screen ever shows a
// blank area or a raw error.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-md", className)} />;
}

export type PaymentStatus = "paid" | "partly" | "owes";

const statusStyle: Record<PaymentStatus, { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-accent-soft text-accent-text" },
  partly: { label: "Partly paid", className: "bg-surface2 text-text" },
  owes: { label: "Owes", className: "bg-danger-soft text-danger-text" },
};

export function StatusChip({ status, className }: { status: PaymentStatus; className?: string }) {
  const { label, className: tone } = statusStyle[status];
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tone, className)}>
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
        "rounded-md px-4 py-3 text-sm font-medium",
        tone === "danger" ? "bg-danger-soft text-danger-text" : "bg-surface2 text-text",
      )}
    >
      {children}
    </div>
  );
}

type PanelProps = { title: string; body?: string; action?: ReactNode; className?: string };

export function EmptyState({ title, body, action, className }: PanelProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-lg bg-surface2 px-6 py-10 text-center", className)}>
      <p className="text-lg font-semibold">{title}</p>
      {body && <p className="max-w-sm text-sm text-muted">{body}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title, body, action, className }: PanelProps) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-2 rounded-lg bg-danger-soft px-6 py-10 text-center", className)}>
      <p className="text-lg font-semibold text-danger-text">{title}</p>
      {body && <p className="max-w-sm text-sm text-text">{body}</p>}
      {action}
    </div>
  );
}
