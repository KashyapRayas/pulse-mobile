import { describe, expect, it } from "vitest";
import { DOT_CELLS, DOT_REST, dotShade } from "./dotShade";

describe("DOT_CELLS", () => {
  it("runs clockwise from the top left: right along the top, down the right, left along the bottom, up the left", () => {
    expect(DOT_CELLS.slice(0, 3)).toEqual([[0, 0], [1, 0], [2, 0]]);
    expect(DOT_CELLS.slice(3, 5)).toEqual([[2, 1], [2, 2]]);
    expect(DOT_CELLS.slice(5, 7)).toEqual([[1, 2], [0, 2]]);
    expect(DOT_CELLS[7]).toEqual([0, 1]);
  });

  it("keeps the centre as the ninth cell", () => {
    expect(DOT_CELLS[8]).toEqual([1, 1]);
    expect(DOT_CELLS).toHaveLength(9);
  });

  it("moves exactly one cell between each pair of neighbouring perimeter cells", () => {
    for (let i = 0; i < 8; i++) {
      const [x, y] = DOT_CELLS[i];
      const [nx, ny] = DOT_CELLS[(i + 1) % 8];
      expect(Math.abs(nx - x) + Math.abs(ny - y)).toBe(1);
    }
  });
});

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
