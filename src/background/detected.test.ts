import { describe, expect, it } from "vitest";
import type { DetectedActivity } from "@/core/algorithms/autoWorkout";
import type { Labelled, Signature } from "@/core/algorithms/sportGuess";
import { DETECTED_SEEN_KEEP, DETECTED_SETTLE_S, DETECTED_STALE_S, decideDetected, dueWindows, type DetectedInput } from "./detected";
import { EMPTY_MARKERS } from "./decide";

const NOW = 1_800_000_000;
const racketSig: Signature = { min: 50, hrr: 0.64, swing: 0.1, surges: 1.2, foot: 0.4, cad: 100, spm: 52, stop: 0.74 };
const win = (endAgo: number, minutes = 50, extra: Partial<DetectedActivity> = {}): DetectedActivity => ({
  start: NOW - endAgo - minutes * 60,
  end: NOW - endAgo,
  avgHr: 140,
  maxHr: 170,
  minutes,
  kind: "walk",
  steps: 3000,
  effort: null,
  sig: racketSig,
  ...extra,
});
const base = (over: Partial<DetectedInput> = {}): DetectedInput => ({
  now: NOW, timeZone: "Asia/Kolkata", source: "health_connect", enabled: true, windows: [win(20 * 60)], history: [], markers: EMPTY_MARKERS, ...over,
});

describe("dueWindows", () => {
  it("waits for the window to settle and drops one that is stale or already announced", () => {
    const fresh = win(DETECTED_SETTLE_S + 1);
    const tooSoon = win(DETECTED_SETTLE_S - 60);
    const stale = win(DETECTED_STALE_S + 60);
    const seen = win(30 * 60);
    expect(dueWindows([fresh, tooSoon, stale, seen], NOW, [seen.start])).toEqual([fresh]);
  });

  it("is oldest first", () => {
    const a = win(3 * 3600);
    const b = win(30 * 60);
    expect(dueWindows([b, a], NOW, [])).toEqual([a, b]);
  });
});

describe("decideDetected", () => {
  it("announces a window that is over, once, and opens the log filled in", () => {
    const [a] = decideDetected(base());
    expect(a.kind).toBe("workout_detected");
    expect(a.title).toBe("Workout detected");
    expect(a.url).toMatch(/^pulse:\/\/workout\/log\?d=\d{4}-\d{2}-\d{2}&start=\d{4}-\d{2}-\d{2}T\d{2}:\d{2}&minutes=50&guess=/);
    expect(a.mark.detectedSeen).toEqual([win(20 * 60).start]);
  });

  it("says the family when the pattern fits one, and never a sport the history does not back", () => {
    const [a] = decideDetected(base());
    expect(a.body).toBe("50 min of activity: Racket sports. Tap to log it.");
    expect(a.url).toContain("guess=badminton,tennis,tableTennis");
  });

  it("names the sport when three close workouts of the person's own agree", () => {
    const history: Labelled[] = [0, 1, 2, 3].map((i) => ({ sport: "badminton", sig: { ...racketSig, hrr: racketSig.hrr + i * 0.01 } }));
    const [a] = decideDetected(base({ history }));
    expect(a.body).toBe("50 min, probably Badminton. Tap to log it.");
    expect(a.url).toContain("guess=badminton");
  });

  it("falls back to the steps' word for a walk, and to the heart rate alone for the rest", () => {
    const walk = win(20 * 60, 40, { sig: null, kind: "walk" });
    expect(decideDetected(base({ windows: [walk] }))[0].body).toBe("40 min, probably Walking. Tap to log it.");
    const cardio = win(20 * 60, 40, { sig: null, kind: "cardio", steps: null });
    expect(decideDetected(base({ windows: [cardio] }))[0].body).toBe("40 min of raised heart rate. Tap to say what it was.");
  });

  it("sends one alert for the newest window and marks the older ones too, so they stay quiet", () => {
    const older = win(4 * 3600, 30);
    const newer = win(20 * 60, 45);
    const out = decideDetected(base({ windows: [older, newer] }));
    expect(out).toHaveLength(1);
    expect(out[0].body).toContain("45 min");
    expect(out[0].mark.detectedSeen).toEqual([older.start, newer.start]);
  });

  it("never repeats a window, and keeps the marker short", () => {
    const w = win(20 * 60);
    expect(decideDetected(base({ markers: { ...EMPTY_MARKERS, detectedSeen: [w.start] } }))).toEqual([]);
    const old = Array.from({ length: DETECTED_SEEN_KEEP }, (_, i) => i + 1);
    expect(decideDetected(base({ markers: { ...EMPTY_MARKERS, detectedSeen: old } }))[0].mark.detectedSeen).toHaveLength(DETECTED_SEEN_KEEP);
  });

  it("is silent with the setting off, on demo data, with no source, or with nothing due", () => {
    expect(decideDetected(base({ enabled: false }))).toEqual([]);
    expect(decideDetected(base({ source: "demo" }))).toEqual([]);
    expect(decideDetected(base({ source: null }))).toEqual([]);
    expect(decideDetected(base({ windows: [] }))).toEqual([]);
    expect(decideDetected(base({ windows: [win(60)] }))).toEqual([]);
  });
});
