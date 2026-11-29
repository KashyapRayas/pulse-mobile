import type { Palette, TokenName } from "./palette";

// Colour strings are "#rrggbb" or "rgba(r, g, b, a)" (palette.ts). Skia and React Native take both.

type Rgba = [number, number, number, number];

export function parseColor(c: string): Rgba {
  if (c === "transparent") return [0, 0, 0, 0];
  if (c.startsWith("#")) {
    const h = c.length === 4 ? [...c.slice(1)].map((x) => x + x).join("") : c.slice(1);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1) as Rgba;
  }
  const m = /^rgba?\(([^)]+)\)$/.exec(c);
  if (!m) throw new Error(`Unsupported colour: ${c}`);
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return [r, g, b, a];
}

const fmt = ([r, g, b, a]: Rgba) => (a === 1 ? `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}` : `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${+a.toFixed(4)})`);

/** `color` at opacity `a` (0-1): color-mix(in srgb, color a*100%, transparent). */
export function alpha(color: string, a: number): string {
  const [r, g, b, a0] = parseColor(color);
  return fmt([r, g, b, a0 * a]);
}

/** color-mix(in srgb, a p%, b): `a` weighted p (0-1), `b` the rest. */
export function mix(a: string, b: string, p: number): string {
  const x = parseColor(a);
  const y = parseColor(b);
  return fmt(x.map((v, i) => v * p + y[i] * (1 - p)) as Rgba);
}

/**
 * `color` turned `hue` degrees round the HSL wheel and moved `lightness` points (−100 to 100) lighter or darker, keeping
 * its saturation and alpha: a neighbouring shade of the same colour ("#4cb782", 30, −16 → a deeper teal green).
 */
export function shiftHue(color: string, hue: number, lightness: number): string {
  const [r, g, b, a] = parseColor(color).map((v, i) => (i < 3 ? v / 255 : v));
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h0 = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const h = (((h0 * 60 + hue) % 360) + 360) % 360;
  const l2 = Math.min(1, Math.max(0, l + lightness / 100));
  const k = (n: number) => (n + h / 30) % 12;
  const c = s * Math.min(l2, 1 - l2);
  const ch = (n: number) => 255 * (l2 - c * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
  return fmt([ch(0), ch(8), ch(4), a]);
}

/**
 * Turns the web's colour strings into concrete ones: `var(--token)` and the two color-mix() shapes the web kit
 * writes inline. This is what lets the ported components keep `partColor()` and `DATA_COLORS[..].css` from
 * src/lib/bands.ts, which return `var(--...)`, and still draw in Skia.
 */
export function resolveCss(value: string, palette: Palette): string {
  const token = (name: string) => {
    const v = palette[name as TokenName];
    if (!v) throw new Error(`Unknown token --${name}`);
    return v;
  };
  const v = value.trim();
  const plain = /^var\(--([a-z0-9-]+)\)$/.exec(v);
  if (plain) return token(plain[1]);
  const mixed = /^color-mix\(in (?:srgb|oklch|oklab), (var\(--[a-z0-9-]+\)|#[0-9a-f]{3,6}) (\d+(?:\.\d+)?)%, (transparent|var\(--[a-z0-9-]+\))\)$/.exec(v);
  if (mixed) {
    const a = resolveCss(mixed[1], palette);
    return mixed[3] === "transparent" ? alpha(a, Number(mixed[2]) / 100) : mix(a, resolveCss(mixed[3], palette), Number(mixed[2]) / 100);
  }
  return v;
}
