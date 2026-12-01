"use client";
// Appearance: Light (the default), Dark or Automatic (follows the phone or laptop). The
// choice is kept on this device; the inline script in the root layout applies it before
// the first paint, so the page never flashes the wrong colours.
import { useEffect, useState } from "react";
import { THEME_KEY } from "@/lib/design/theme";
import { cn } from "@/lib/utils";

type Theme = "light" | "dark" | "system";
const OPTIONS: { key: Theme; label: string }[] = [
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
  { key: "system", label: "Automatic" },
];

function apply(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("theme-dark", dark);
}

export function Appearance() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "system") setTheme(saved);
  }, []);

  useEffect(() => {
    if (theme !== "system") return;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => apply("system");
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [theme]);

  function choose(next: Theme) {
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    apply(next);
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-headline">Appearance</h2>
      <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-3 gap-1 rounded-full bg-fill p-1">
        {OPTIONS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={theme === key}
            onClick={() => choose(key)}
            className={cn("press min-h-tap rounded-full text-subhead font-semibold", theme === key ? "bg-surface text-text shadow-card" : "text-muted")}
          >
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
