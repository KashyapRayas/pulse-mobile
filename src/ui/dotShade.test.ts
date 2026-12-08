import { describe, expect, it } from "vitest";
import { DOT_REST, dotShade } from "./dotShade";

describe("dotShade", () => {
  it("lights the head and the two cells it has just left, clockwise", () => {
    expect(dotShade(0, 0)).toBe(1);
    expect(dotShade(0, 7)).toBe(0.55);
    expect(dotShade(0, 6)).toBe(0.3);
    expect(dotShade(0, 5)).toBe(DOT_REST);
  });

  it("wraps at the top of the matrix", () => {
    expect(dotShade(1, 0)).toBe(0.55);
    expect(dotShade(1, 7)).toBe(0.3);
    expect(dotShade(1, 6)).toBe(DOT_REST);
  });

  it("keeps the centre out of the run, whatever the head", () => {
    for (let head = 0; head < 8; head++) expect(dotShade(head, 8)).toBe(DOT_REST);
  });

  it("gives every perimeter cell exactly one head and two shades for every head", () => {
    for (let head = 0; head < 8; head++) {
      const shades = Array.from({ length: 8 }, (_, i) => dotShade(head, i));
      expect(shades.filter((s) => s === 1)).toHaveLength(1);
      expect(shades.filter((s) => s === 0.55)).toHaveLength(1);
      expect(shades.filter((s) => s === 0.3)).toHaveLength(1);
      expect(shades.filter((s) => s === DOT_REST)).toHaveLength(5);
    }
  });
});
