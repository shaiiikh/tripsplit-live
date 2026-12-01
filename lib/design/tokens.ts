// Design tokens, following Apple's Human Interface Guidelines (iOS 26): grouped
// backgrounds, one tint, system colours for meaning only, the Dynamic Type scale, an
// 4-to-32 spacing scale and iOS springs. Tailwind reads these (tailwind.config.ts) and
// turns the colours into CSS variables, so components only ever use token names. A unit
// test checks every text pair for WCAG AA in both themes. Where Apple's default colour
// fails AA we use Apple's own "Increase Contrast" value instead (docs/DECISIONS.md).

export type Palette = {
  bg: string; // systemGroupedBackground: the page
  surface: string; // secondarySystemGroupedBackground: cards and rows
  surface2: string; // tertiary: inset fills inside cards
  raised: string; // sheets and raised panels
  text: string; // label
  muted: string; // secondaryLabel (AA-adjusted)
  faint: string; // tertiaryLabel: decorative only (chevrons, disabled), never body text
  separator: string; // hairlines between rows
  fill: string; // systemFill: skeletons, tracks
  accent: string; // the tint as a fill (buttons, toggles, progress)
  onAccent: string; // label on a tint fill
  accentText: string; // tint as text (links, plain buttons)
  accentSoft: string; // tinted fill for secondary buttons
  focus: string;
  success: string; // system green (icons and fills)
  successText: string;
  successSoft: string;
  warning: string; // system orange
  warningText: string;
  warningSoft: string;
  danger: string; // system red
  dangerText: string;
  dangerSoft: string;
  // Soft avatar backgrounds, picked from a name (decoration behind an emoji, never text).
  // Trip cost categories (transport, hotel, food): three clearly different colours, the
  // same on the projector donut and the phone Trip tab, each with its icon and a text label.
  catTransport: string;
  catHotel: string;
  catFood: string;
  avatar0: string;
  avatar1: string;
  avatar2: string;
  avatar3: string;
};

// Blends a colour over a background at an alpha, giving the exact hex the eye sees, so
// tinted fills can be contrast-tested like any other colour.
function mix(hex: string, over: string, alpha: number): string {
  const channel = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return (
    "#" +
    [1, 3, 5]
      .map((i) => Math.round(channel(hex, i) * alpha + channel(over, i) * (1 - alpha)))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

const TINT = "#19B37B"; // the workshop green
const TINT_DARK_TEXT = "#0B7A53"; // the same green, dark enough for text on light backgrounds

export const palette: { light: Palette; dark: Palette } = {
  light: {
    bg: "#EEF2F6", // soft grey-blue page (fintech apps), white cards float on it
    surface: "#FFFFFF",
    surface2: "#F3F5F9",
    raised: "#EEF2F6", // sheets use the page colour so white rows sit on it
    text: "#000000",
    muted: "#6C6C70",
    faint: "#A2A2A7",
    separator: "#DDE2EA",
    fill: "#E2E7EE",
    accent: TINT_DARK_TEXT,
    onAccent: "#FFFFFF",
    accentText: TINT_DARK_TEXT,
    accentSoft: mix(TINT, "#FFFFFF", 0.14),
    focus: TINT_DARK_TEXT,
    success: "#34C759",
    successText: "#1B6E2F",
    successSoft: mix("#34C759", "#FFFFFF", 0.15),
    warning: "#FF9500",
    warningText: "#9A4700",
    warningSoft: mix("#FF9500", "#FFFFFF", 0.15),
    danger: "#FF3B30",
    dangerText: "#C1000F",
    dangerSoft: mix("#FF3B30", "#FFFFFF", 0.12),
    catTransport: "#1B7A36",
    catHotel: "#0062CC",
    catFood: "#B25000",
    avatar0: mix("#34C759", "#FFFFFF", 0.2),
    avatar1: mix("#FF9500", "#FFFFFF", 0.2),
    avatar2: mix("#0A84FF", "#FFFFFF", 0.18),
    avatar3: mix("#FFCC00", "#FFFFFF", 0.28),
  },
  dark: {
    bg: "#000000",
    surface: "#1C1C1E",
    surface2: "#3A3A3C",
    raised: "#2C2C2E",
    text: "#FFFFFF",
    muted: "#AEAEB2",
    faint: "#636366",
    separator: "#38383A",
    fill: "#3A3A3C",
    accent: TINT,
    onAccent: "#000000",
    accentText: TINT,
    accentSoft: mix(TINT, "#1C1C1E", 0.15),
    focus: TINT,
    success: "#30D158",
    successText: "#30D158",
    successSoft: mix("#30D158", "#1C1C1E", 0.15),
    warning: "#FF9F0A",
    warningText: "#FF9F0A",
    warningSoft: mix("#FF9F0A", "#1C1C1E", 0.15),
    danger: "#FF453A",
    dangerText: "#FF8A84",
    dangerSoft: mix("#FF453A", "#1C1C1E", 0.15),
    catTransport: "#30D158",
    catHotel: "#409CFF",
    catFood: "#FF9F0A",
    avatar0: mix("#30D158", "#1C1C1E", 0.25),
    avatar1: mix("#FF9F0A", "#1C1C1E", 0.25),
    avatar2: mix("#0A84FF", "#1C1C1E", 0.28),
    avatar3: mix("#FFD60A", "#1C1C1E", 0.22),
  },
};

// Text pairs that must meet WCAG AA (4.5:1) in both themes.
export const contrastPairs: [keyof Palette, keyof Palette][] = [
  ["text", "bg"],
  ["text", "surface"],
  ["text", "raised"],
  ["muted", "bg"],
  ["muted", "surface"],
  ["muted", "raised"],
  ["accentText", "bg"],
  ["accentText", "surface"],
  ["accentText", "raised"],
  ["accentText", "accentSoft"],
  ["onAccent", "accent"],
  ["successText", "successSoft"],
  ["warningText", "warningSoft"],
  ["dangerText", "dangerSoft"],
  ["dangerText", "surface"],
  // A focused form row turns surface2, and its error text must still pass.
  ["text", "surface2"],
  ["muted", "surface2"],
  ["dangerText", "surface2"],
];

// Non-text pairs (WCAG 1.4.11, 3:1): control fills and focus rings against their surroundings.
export const nonTextPairs: [keyof Palette, keyof Palette][] = [
  ["accent", "surface"],
  ["accent", "bg"],
  ["focus", "surface"],
  ["focus", "bg"],
  ["catTransport", "surface"],
  ["catHotel", "surface"],
  ["catFood", "surface"],
];

// Dynamic Type (iOS default size), in rem so it follows the phone's text size setting.
// [size, line height, letter spacing]. Titles get Apple's tighter tracking.
const px = (n: number) => `${n / 16}rem`;
export const fontSize = {
  caption: [px(12), { lineHeight: px(16) }],
  footnote: [px(13), { lineHeight: px(18) }],
  subhead: [px(15), { lineHeight: px(20) }],
  callout: [px(16), { lineHeight: px(21) }],
  body: [px(17), { lineHeight: px(22), letterSpacing: "-0.026em" }],
  headline: [px(17), { lineHeight: px(22), letterSpacing: "-0.026em", fontWeight: "600" }],
  title3: [px(20), { lineHeight: px(25), letterSpacing: "-0.023em" }],
  title2: [px(22), { lineHeight: px(28), letterSpacing: "-0.02em" }],
  title1: [px(28), { lineHeight: px(34), letterSpacing: "-0.014em" }],
  "large-title": [px(34), { lineHeight: px(41), letterSpacing: "-0.012em", fontWeight: "700" }],
  // Projector sizes, Fitness-style big numbers.
  display: [px(64), { lineHeight: "1", letterSpacing: "-0.02em" }],
  mega: [px(112), { lineHeight: "1", letterSpacing: "-0.03em" }],
} as const;

export const fontFamily = {
  sans: ["-apple-system", "BlinkMacSystemFont", '"SF Pro Text"', '"SF Pro Display"', "Inter", "system-ui", "sans-serif"],
  // Money numbers: SF Pro Rounded where the system has it, otherwise the normal stack.
  rounded: ["ui-rounded", '"SF Pro Rounded"', "-apple-system", "BlinkMacSystemFont", "system-ui", "sans-serif"],
};

// Spacing for padding, margins and gaps: only 4, 8, 12, 16, 20, 24 and 32 px.
export const spacing = {
  0: "0",
  1: px(4),
  2: px(8),
  3: px(12),
  4: px(16),
  5: px(20),
  6: px(24),
  8: px(32),
} as const;

export const radius = {
  sm: px(8),
  button: px(12),
  card: px(20),
  sheet: px(28),
} as const;

// iOS motion: springs around stiffness 300 and damping 30; nothing longer than 400 ms.
export const duration = { press: "120ms", fast: "200ms", base: "280ms", sheet: "380ms" } as const;
export const easing = {
  out: "cubic-bezier(0.23, 1, 0.32, 1)",
  // A gentle overshoot for sheets sliding up.
  spring: "cubic-bezier(0.34, 1.26, 0.64, 1)",
} as const;
export const spring = {
  ios: { type: "spring", stiffness: 300, damping: 30 },
  listInsert: { type: "spring", stiffness: 300, damping: 30 },
  // Same iOS spring for count-ups: settles in about 0.3 s, inside the 400 ms rule.
  number: { type: "spring", stiffness: 300, damping: 30 },
} as const;
