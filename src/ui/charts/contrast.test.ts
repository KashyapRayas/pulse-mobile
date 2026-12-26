import { describe, expect, it } from "vitest";
import { DATA_COLORS } from "@/lib/bands";
import { alpha, parseColor, resolveCss } from "../color";
import { PALETTES, type Scheme } from "../palette";
import { MUTED_COLUMN_ALPHA } from "./geometry";

// WCAG 2.x contrast of colours that sit on the card, in both themes. The light card is white; text needs 4.5 : 1 and a
// graphic that carries data 3 : 1 (or, for the muted columns, as much as keeps the highlight dominant: see geometry.ts).

const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** The colour `fg` (any alpha) paints over the opaque `bg`, as a [r, g, b] triple. */
function over(fg: string, bg: string): [number, number, number] {
  const [r, g, b, a] = parseColor(fg);
  const back = parseColor(bg);
  return [r, g, b].map((v, i) => v * a + back[i] * (1 - a)) as [number, number, number];
}
const lumOf = ([r, g, b]: [number, number, number]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
/** Contrast of `fg` painted over the opaque `bg`. */
function ratio(fg: string, bg: string) {
  const [a, b] = [lumOf(over(fg, bg)), lumOf(over(bg, bg))].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
const SCHEMES: Scheme[] = ["light", "dark"];
const card = (s: Scheme) => PALETTES[s].card;

describe("text a chart or band draws is legible on the card", () => {
  // The stage and energy colours have no darker text variant (rem and deep reach 4.2 and 4.1 on the light card).
  const WITH_TEXT_VARIANT = Object.entries(DATA_COLORS).filter(([k]) => !/^(stage-(rem|light|deep)|energy-|chart-5|muted)/.test(k));
  for (const s of SCHEMES) {
    for (const [name, d] of WITH_TEXT_VARIANT) {
      it(`${s}: ${name} textCss is at least 4.5 : 1`, () => {
        expect(ratio(resolveCss(d.textCss, PALETTES[s]), card(s))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("the text class and the chart's textCss name the same token, so a number and its chart label are one colour", () => {
    for (const [name, d] of Object.entries(DATA_COLORS)) {
      const cls = d.text.replace(/^text-/, "");
      if (!(cls in PALETTES.light) || cls === name) continue; // a fill used as its own text (stage, energy): no variant
      expect(d.textCss, name).toBe(`var(--${cls})`);
    }
  });
});

describe("the columns that are not highlighted stay visible", () => {
  for (const s of SCHEMES) {
    it(`${s}: at least 2.4 : 1 on the card, where the dial's track was 1.2`, () => {
      const p = PALETTES[s];
      expect(ratio(p["dial-track"], card(s))).toBeLessThan(1.3);
      expect(ratio(alpha(p.foreground, MUTED_COLUMN_ALPHA), card(s))).toBeGreaterThanOrEqual(2.4);
    });
  }

  it("the highlight stays the stronger element in grayscale: darker than the muted columns in light, lighter in dark", () => {
    const hi = (s: Scheme) => lumOf(over(PALETTES[s]["chart-5"], card(s)));
    const muted = (s: Scheme) => lumOf(over(alpha(PALETTES[s].foreground, MUTED_COLUMN_ALPHA), card(s)));
    expect(hi("light")).toBeLessThan(muted("light"));
    expect(hi("dark")).toBeGreaterThan(muted("dark"));
  });
});
