"use client";
// iOS-style bottom tab bar: icon over a short label, the tint for the selected tab, frosted
// glass, pinned above the home indicator. Tabs switch panels in place (role="tablist").
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type TabItem<T extends string> = { key: T; label: string; icon: LucideIcon; badge?: number };

export function TabBar<T extends string>({ tabs, value, onChange, label }: { tabs: TabItem<T>[]; value: T; onChange: (tab: T) => void; label: string }) {
  return (
    <nav className="glass pb-safe fixed inset-x-0 bottom-0 z-10 shadow-bar">
      <div
        role="tablist"
        aria-label={label}
        className="px-screen mx-auto grid max-w-md"
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
          const i = tabs.findIndex((t) => t.key === value);
          const next = tabs[(i + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length].key;
          onChange(next);
          document.getElementById(`tab-${next}`)?.focus();
        }}
      >
        {tabs.map(({ key, label: text, icon: Icon, badge }) => {
          const selected = key === value;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`tab-${key}`}
              aria-selected={selected}
              aria-controls={`panel-${key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(key)}
              className={cn(
                "press relative flex min-h-[3.25rem] flex-col items-center justify-center gap-1 pt-2 text-caption font-semibold",
                selected ? "text-accent-text" : "text-muted",
              )}
            >
              <span className="relative">
                <Icon aria-hidden className="size-6" strokeWidth={selected ? 2.4 : 1.8} />
                {badge ? (
                  <span key={badge} className="pop-in absolute -right-3 -top-1 inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-danger px-1 text-caption font-bold text-white">
                    {badge}
                  </span>
                ) : null}
              </span>
              {text}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function TabPanel<T extends string>({ tab, value, children }: { tab: T; value: T; children: React.ReactNode }) {
  return (
    <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} hidden={tab !== value} className={tab === value ? "fade-in flex flex-col gap-5" : "hidden"}>
      {children}
    </div>
  );
}
