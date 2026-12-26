import { describe, expect, it } from "vitest";
import { liveBarLabel } from "./liveBarLabel";

describe("liveBarLabel", () => {
  it("says recording only while it is recording", () => {
    expect(liveBarLabel("recording", "Run")).toBe("Run recording. Open the live screen");
  });

  it("says paused for a paused or interrupted workout, which the bar draws as paused", () => {
    for (const status of ["paused", "interrupted"]) {
      const label = liveBarLabel(status, "Run");
      expect(label).toBe("Run paused. Open the live screen");
      expect(label).not.toContain("recording");
    }
  });
});
