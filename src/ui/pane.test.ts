import { describe, expect, it } from "vitest";
import { PANE_CLOSE_AT, PANE_FLICK, paneScrimHidden, shouldClosePane } from "./pane";

describe("shouldClosePane", () => {
  it("closes a drag past a quarter of the pane's height", () => {
    expect(shouldClosePane(400 * PANE_CLOSE_AT + 1, 0, 400)).toBe(true);
    expect(shouldClosePane(400 * PANE_CLOSE_AT, 0, 400)).toBe(false);
    expect(shouldClosePane(100, 0, 400)).toBe(false);
  });

  it("closes a short, fast flick", () => {
    expect(shouldClosePane(20, PANE_FLICK + 1, 400)).toBe(true);
    expect(shouldClosePane(20, PANE_FLICK, 400)).toBe(false);
  });

  it("takes only a flick before the pane has measured itself", () => {
    expect(shouldClosePane(10_000, 0, 0)).toBe(false);
    expect(shouldClosePane(10, PANE_FLICK + 1, 0)).toBe(true);
  });

  it("never closes on an upward drag", () => {
    expect(shouldClosePane(-300, -1000, 400)).toBe(false);
  });
});

describe("paneScrimHidden", () => {
  it("hides the scrim when the pane has its own exit", () => {
    expect(paneScrimHidden(true, false)).toBe(true);
    expect(paneScrimHidden(false, true)).toBe(true);
  });

  it("keeps the scrim reachable when it is the only exit (the calendar)", () => {
    expect(paneScrimHidden(false, false)).toBe(false);
  });
});
