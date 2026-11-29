import { describe, expect, it } from "vitest";
import { mix, parseColor, shiftHue } from "./color";

describe("shiftHue", () => {
  it("returns the colour unchanged at no shift", () => {
    expect(shiftHue("#4cb782", 0, 0)).toBe("#4cb782");
    expect(shiftHue("#e5484d", 0, 0)).toBe("#e5484d");
  });

  it("turns the hue round the wheel and wraps past 0 and 360", () => {
    expect(shiftHue("#ff0000", 120, 0)).toBe("#00ff00");
    expect(shiftHue("#ff0000", -120, 0)).toBe("#0000ff");
    expect(shiftHue("#0000ff", 240, 0)).toBe("#00ff00");
  });

  it("moves lightness by points and clamps at black and white", () => {
    expect(shiftHue("#ff0000", 0, -25)).toBe("#800000");
    expect(shiftHue("#ff0000", 0, -80)).toBe("#000000");
    expect(shiftHue("#ff0000", 0, 80)).toBe("#ffffff");
  });

  it("leaves greys grey and keeps alpha", () => {
    expect(shiftHue("#808080", 90, 0)).toBe("#808080");
    expect(parseColor(shiftHue("rgba(255, 0, 0, 0.5)", 120, 0))).toEqual([0, 255, 0, 0.5]);
  });

  it("gives the Energy meter's green a deeper teal start", () => {
    const [r, g, b] = parseColor(shiftHue("#4cb782", 30, -16));
    expect(g).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(parseColor("#4cb782")[2] - 40);
    expect(r + g + b).toBeLessThan(76 + 183 + 130);
  });
});

describe("mix", () => {
  it("weights the first colour by p", () => {
    expect(mix("#ffffff", "#000000", 1)).toBe("#ffffff");
    expect(mix("#ffffff", "#000000", 0)).toBe("#000000");
  });
});
