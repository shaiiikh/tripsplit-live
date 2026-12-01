// Design tokens: the single source for colour, type, spacing, radius, shadow and motion.
// Tailwind reads these (tailwind.config.ts) and turns the colours into CSS variables, so
// components only ever use token names. A unit test checks every text colour pair for
// WCAG AA contrast in both themes.

export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  text: string;
  muted: string;
  border: string;
  inputBorder: string;
  accent: string;
  accentText: string;
  onAccent: string;
  accentSoft: string;
  danger: string;
  onDanger: string;
  dangerSoft: string;
  dangerText: string;
  focus: string;
};

// Calm off-white and near-black, with one accent: "Attabad teal", after the lake on the
// road to Hunza. Red is reserved for errors and "owes", never decoration.
export const palette: { light: Palette; dark: Palette } = {
  light: {
    bg: "#FAF9F6",
    surface: "#FFFFFF",
    surface2: "#F1EFEA",
    text: "#141414",
    muted: "#5C5A55",
    border: "#E2DFD8",
    inputBorder: "#8C887F",
    accent: "#0B7A75",
    accentText: "#0A6964",
    onAccent: "#FFFFFF",
    accentSoft: "#E1F1EF",
    danger: "#B42318",
    onDanger: "#FFFFFF",
    dangerSoft: "#FCEBE9",
    dangerText: "#A21F15",
    focus: "#0B7A75",
  },
  dark: {
    bg: "#111111",
    surface: "#1A1A1A",
    surface2: "#252523",
    text: "#F2F1EE",
    muted: "#A8A59F",
    border: "#33322F",
    inputBorder: "#6E6B65",
    accent: "#3DBDB2",
    accentText: "#5FD1C7",
    onAccent: "#06211F",
    accentSoft: "#12302E",
    danger: "#F97066",
    onDanger: "#2A0805",
    dangerSoft: "#3A1714",
    dangerText: "#FDA29B",
    focus: "#5FD1C7",
  },
};

// Text and background pairs that must meet WCAG AA (4.5:1) in both themes.
export const contrastPairs: [keyof Palette, keyof Palette][] = [
  ["text", "bg"],
  ["text", "surface"],
  ["text", "surface2"],
  ["muted", "bg"],
  ["muted", "surface"],
  ["muted", "surface2"],
  ["accentText", "bg"],
  ["accentText", "surface"],
  ["accentText", "accentSoft"],
  ["onAccent", "accent"],
  ["dangerText", "bg"],
  ["dangerText", "surface"],
  ["dangerText", "dangerSoft"],
  ["onDanger", "danger"],
];

// Borders that mark a control (inputs) must reach 3:1 against what is around them.
export const nonTextPairs: [keyof Palette, keyof Palette][] = [
  ["inputBorder", "bg"],
  ["inputBorder", "surface"],
  ["accent", "bg"],
  ["accent", "surface"],
];

// Type scale in rem, so it follows the phone's text size setting. Body is 17px like iOS.
export const fontSize = {
  xs: ["0.8125rem", { lineHeight: "1.125rem" }],
  sm: ["0.9375rem", { lineHeight: "1.375rem" }],
  base: ["1.0625rem", { lineHeight: "1.5rem" }],
  lg: ["1.25rem", { lineHeight: "1.75rem" }],
  xl: ["1.5rem", { lineHeight: "2rem" }],
  "2xl": ["2rem", { lineHeight: "2.375rem" }],
  "3xl": ["2.75rem", { lineHeight: "3rem" }],
  display: ["4rem", { lineHeight: "1" }],
  mega: ["7rem", { lineHeight: "1" }],
} as const;

export const fontFamily = {
  sans: [
    "-apple-system",
    "BlinkMacSystemFont",
    '"SF Pro Text"',
    "Inter",
    '"Segoe UI"',
    "Roboto",
    '"Noto Sans"',
    "sans-serif",
  ],
};

export const radius = { sm: "0.5rem", md: "0.75rem", lg: "1rem", xl: "1.5rem" } as const;

export const shadow = {
  card: "0 1px 2px rgb(0 0 0 / 0.04), 0 1px 1px rgb(0 0 0 / 0.03)",
  sheet: "0 -8px 32px rgb(0 0 0 / 0.12)",
} as const;

// Motion: short durations and strong ease-out curves; springs for things that move.
export const duration = { press: "160ms", fast: "200ms", base: "260ms", sheet: "420ms" } as const;
export const easing = {
  out: "cubic-bezier(0.23, 1, 0.32, 1)",
  inOut: "cubic-bezier(0.77, 0, 0.175, 1)",
  drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
} as const;
export const spring = {
  listInsert: { type: "spring", duration: 0.45, bounce: 0.15 },
  number: { type: "spring", duration: 0.8, bounce: 0 },
} as const;
