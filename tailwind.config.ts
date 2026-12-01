// Tailwind theme built only from lib/design/tokens.ts. Colours become CSS variables that
// follow the system's light or dark setting (the `.theme-dark` class forces dark, for the
// projector). Padding, margins and gaps can only use the 4-to-32 spacing scale.
import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import defaultTheme from "tailwindcss/defaultTheme";
import { duration, easing, fontFamily, fontSize, palette, radius, spacing, type Palette } from "./lib/design/tokens";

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
    colors: { transparent: "transparent", current: "currentColor", white: "#FFFFFF", black: "#000000", ...colors },
    fontFamily,
    fontSize: fontSize as unknown as Record<string, [string, Record<string, string>]>,
    borderRadius: { none: "0", ...radius, full: "9999px" },
    boxShadow: { none: "none", card: "0 1px 2px rgb(16 24 40 / 0.04), 0 2px 8px rgb(16 24 40 / 0.05)", bar: "0 -1px 0 rgb(16 24 40 / 0.06)" },
    padding: spacing,
    margin: { ...spacing, auto: "auto" },
    gap: spacing,
    space: spacing,
    inset: { ...defaultTheme.spacing, ...spacing },
    extend: {
      transitionDuration: duration,
      transitionTimingFunction: easing,
      minHeight: { tap: "2.75rem", button: "3.125rem" },
      minWidth: { tap: "2.75rem" },
      borderWidth: { hairline: "0.5px" },
    },
  },
  plugins: [
    plugin(({ addBase, addUtilities }) => {
      addBase({
        ":root": { ...cssVariables(palette.light), colorScheme: "light" },
        "@media (prefers-color-scheme: dark)": {
          ":root": { ...cssVariables(palette.dark), colorScheme: "dark" },
        },
        ".theme-dark": { ...cssVariables(palette.dark), colorScheme: "dark" },
      });
      addUtilities({
        // Safe areas keep content clear of the notch, Dynamic Island and home indicator.
        ".pt-safe": { paddingTop: "max(1rem, env(safe-area-inset-top))" },
        ".pb-safe": { paddingBottom: "max(1rem, env(safe-area-inset-bottom))" },
        // Screen margins: 16 px on phones, 20 px on larger screens, plus the safe area.
        ".px-screen": {
          paddingLeft: "max(1rem, env(safe-area-inset-left))",
          paddingRight: "max(1rem, env(safe-area-inset-right))",
          "@media (min-width: 40rem)": {
            paddingLeft: "max(1.25rem, env(safe-area-inset-left))",
            paddingRight: "max(1.25rem, env(safe-area-inset-right))",
          },
        },
        ".tabular": { fontVariantNumeric: "tabular-nums" },
        ".money": { fontFamily: fontFamily.rounded.join(", "), fontVariantNumeric: "tabular-nums" },
      });
    }),
  ],
} satisfies Config;
