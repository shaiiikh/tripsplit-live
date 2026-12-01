// Tailwind theme built only from lib/design/tokens.ts. Colours become CSS variables that
// switch with the system's light or dark setting, so components use names like `bg-surface`
// and never raw hex values.
import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import {
  duration,
  easing,
  fontFamily,
  fontSize,
  palette,
  radius,
  shadow,
  type Palette,
} from "./lib/design/tokens";

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function cssVariables(p: Palette) {
  return Object.fromEntries(Object.entries(p).map(([name, value]) => [`--c-${kebab(name)}`, value]));
}

const colors = Object.fromEntries(
  Object.keys(palette.light).map((name) => [kebab(name), `var(--c-${kebab(name)})`]),
);

export default {
  darkMode: "media",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}"],
  theme: {
    colors: { transparent: "transparent", current: "currentColor", ...colors },
    fontFamily,
    fontSize: fontSize as unknown as Record<string, [string, { lineHeight: string }]>,
    borderRadius: { none: "0", ...radius, full: "9999px" },
    boxShadow: { none: "none", ...shadow },
    extend: {
      transitionDuration: duration,
      transitionTimingFunction: easing,
      minHeight: { tap: "2.75rem" },
      minWidth: { tap: "2.75rem" },
    },
  },
  plugins: [
    plugin(({ addBase, addUtilities }) => {
      addBase({
        ":root": { ...cssVariables(palette.light), colorScheme: "light" },
        "@media (prefers-color-scheme: dark)": {
          ":root": { ...cssVariables(palette.dark), colorScheme: "dark" },
        },
      });
      // Safe-area padding keeps content clear of the notch, Dynamic Island and home bar.
      addUtilities({
        ".pt-safe": { paddingTop: "max(1rem, env(safe-area-inset-top))" },
        ".pb-safe": { paddingBottom: "max(1rem, env(safe-area-inset-bottom))" },
        ".px-safe": {
          paddingLeft: "max(1rem, env(safe-area-inset-left))",
          paddingRight: "max(1rem, env(safe-area-inset-right))",
        },
        ".tabular": { fontVariantNumeric: "tabular-nums" },
      });
    }),
  ],
} satisfies Config;
