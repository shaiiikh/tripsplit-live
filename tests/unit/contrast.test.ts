// Every text pair meets WCAG AA (4.5:1) and every control colour 3:1, in both themes.
// The printed table is copied into docs/DECISIONS.md.
import { describe, expect, it } from "vitest";
import { contrastPairs, nonTextPairs, palette } from "@/lib/design/tokens";

function luminance(hex: string) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("palette contrast", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const [fg, bg] of contrastPairs) {
      it(`${theme}: ${fg} on ${bg} is at least 4.5:1`, () => {
        expect(contrast(palette[theme][fg], palette[theme][bg])).toBeGreaterThanOrEqual(4.5);
      });
    }
    for (const [fg, bg] of nonTextPairs) {
      it(`${theme}: ${fg} against ${bg} is at least 3:1`, () => {
        expect(contrast(palette[theme][fg], palette[theme][bg])).toBeGreaterThanOrEqual(3);
      });
    }
  }
});
