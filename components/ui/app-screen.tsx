// One phone-width column for every screen. On a phone it is the page itself. On a laptop
// or projector it sits inside a drawn iPhone (titanium edge, side buttons, Dynamic Island,
// a 9:41 status bar and the home indicator), so the big screen shows exactly what students
// see on their phones. The screen is a transformed box, so the fixed tab bar and the
// launch animation pin to it, not the window. On phones the frame parts are not shown.
import type { ReactNode } from "react";
import { BatteryFull, Signal, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";
import { Splash } from "./splash";

function StatusBar() {
  return (
    <div className="device-status" aria-hidden>
      <span className="text-subhead font-semibold">9:41</span>
      <span className="flex items-center gap-1">
        <Signal className="size-4" strokeWidth={2.6} />
        <Wifi className="size-4" strokeWidth={2.6} />
        <BatteryFull className="size-6" strokeWidth={1.8} />
      </span>
    </div>
  );
}

export function AppScreen({ children, tabBar, bar, className }: { children: ReactNode; tabBar?: ReactNode; bar?: ReactNode; className?: string }) {
  return (
    <div className="device-shell">
      <span className="device-button device-button-action" aria-hidden />
      <span className="device-button device-button-volume-up" aria-hidden />
      <span className="device-button device-button-volume-down" aria-hidden />
      <span className="device-button device-button-power" aria-hidden />
      <div className="device">
        <StatusBar />
        <Splash />
        <div className="device-scroll">
          <main className={cn("pt-safe px-screen mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 pb-8", (tabBar || bar) && "pb-[7.5rem]", className)}>{children}</main>
        </div>
        {bar}
        {tabBar}
      </div>
    </div>
  );
}

/** Screen top: the app bar (brand on the left, an optional item on the right), then the
 *  screen's large title with an optional line above it. */
export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="flex flex-col gap-3 pt-1">
      <div className="flex min-h-tap items-center justify-between gap-3">
        <Brand size="sm" />
        {right}
      </div>
      <div className="min-w-0">
        {subtitle && <p className="text-footnote text-muted">{subtitle}</p>}
        <h1 className="line-clamp-2 break-words text-title1 font-bold tracking-tight">{title}</h1>
      </div>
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
