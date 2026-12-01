// One phone-width column for every screen, on phones and on a laptop or projector alike:
// the app always looks like the mobile app, centred on the grey-blue page.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AppScreen({ children, tabBar, bar, className }: { children: ReactNode; tabBar?: ReactNode; bar?: ReactNode; className?: string }) {
  return (
    <>
      <main className={cn("pt-safe px-screen mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 pb-8", (tabBar || bar) && "pb-28", className)}>{children}</main>
      {bar}
      {tabBar}
    </>
  );
}

/** Screen title row: a large title, an optional line under it and an optional item on the right. */
export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 pt-2">
      <div className="min-w-0">
        {subtitle && <p className="text-subhead text-muted">{subtitle}</p>}
        <h1 className="line-clamp-2 break-words text-large-title">{title}</h1>
      </div>
      {right}
    </header>
  );
}

/** White rounded card with a soft shadow, the base of every block on the page. */
export function Card({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <section aria-label={label} className={cn("rounded-card bg-surface p-5 shadow-card", className)}>
      {children}
    </section>
  );
}
