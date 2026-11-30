import { describe, expect, it } from "vitest";
import type { IllnessLevel } from "../scoring/illness";
import { illnessEpisodes, isStrongIllnessSignal, STRONG_ILLNESS_SCORE, STRONG_ILLNESS_SIGNALS, type IllnessTimelineDay } from "./illnessTimeline";

const day = (day: string, level: IllnessLevel | null, score = 40, signalCount = 2): IllnessTimelineDay => ({
  day,
  result: level === null ? null : { level, score, signalCount, firedSignals: ["RHR up", "HRV down"].slice(0, signalCount), baselineTrusted: true },
});

describe("strong illness signal", () => {
  it("needs a raised score of 75 and three corroborating signals", () => {
    expect(STRONG_ILLNESS_SCORE).toBe(75);
    expect(STRONG_ILLNESS_SIGNALS).toBe(3);
    expect(isStrongIllnessSignal({ level: "raised", score: 75, signalCount: 3 })).toBe(true);
    expect(isStrongIllnessSignal({ level: "raised", score: 100, signalCount: 4 })).toBe(true);
  });

  it("never calls a mild, suppressed, or logged-only result strong", () => {
    expect(isStrongIllnessSignal({ level: "raised", score: 74.99, signalCount: 3 })).toBe(false);
    expect(isStrongIllnessSignal({ level: "raised", score: 90, signalCount: 2 })).toBe(false);
    expect(isStrongIllnessSignal({ level: "mild", score: 90, signalCount: 3 })).toBe(false);
    expect(isStrongIllnessSignal({ level: "suppressed", score: 90, signalCount: 3 })).toBe(false);
    expect(isStrongIllnessSignal({ level: "alreadyUnwell", score: 90, signalCount: 3 })).toBe(false);
  });
});

describe("illness episodes", () => {
  it("groups adjacent mild, raised and logged-unwell nights and reports the peak", () => {
    const episodes = illnessEpisodes([
      day("2026-08-01", "quiet", 0),
      day("2026-08-02", "mild", 30),
      day("2026-08-03", "raised", 80, 3),
      day("2026-08-04", "alreadyUnwell", 55),
      day("2026-08-05", "quiet", 0),
    ]);
    expect(episodes).toHaveLength(1);
    expect(episodes[0]).toMatchObject({ start: "2026-08-02", end: "2026-08-04", peakScore: 80, strong: true });
    expect(episodes[0].days).toHaveLength(3);
  });

  it("does not join episodes across quiet, suppressed, missing, or untrusted nights", () => {
    const untrusted = { ...day("2026-08-06", "raised", 80, 3), result: { ...day("2026-08-06", "raised", 80, 3).result!, baselineTrusted: false } };
    const episodes = illnessEpisodes([
      day("2026-08-01", "raised", 55),
      day("2026-08-02", "suppressed", 40),
      day("2026-08-03", "raised", 60),
      day("2026-08-04", null),
      day("2026-08-05", "raised", 65),
      untrusted,
      day("2026-08-07", "raised", 70),
    ]);
    expect(episodes.map((e) => [e.start, e.end])).toEqual([
      ["2026-08-07", "2026-08-07"],
      ["2026-08-05", "2026-08-05"],
      ["2026-08-03", "2026-08-03"],
      ["2026-08-01", "2026-08-01"],
    ]);
  });

  it("sorts input causally and returns newest episodes first", () => {
    const episodes = illnessEpisodes([day("2026-08-10", "mild"), day("2026-08-01", "raised", 55), day("2026-08-09", "mild")]);
    expect(episodes.map((e) => e.start)).toEqual(["2026-08-09", "2026-08-01"]);
  });
});
