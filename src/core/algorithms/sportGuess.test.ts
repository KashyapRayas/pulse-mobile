import { describe, expect, it } from "vitest";
import { distance, familyScores, guessSport, signatureOf, type Labelled, type Signature } from "./sportGuess";

const REST = 60;
const MAX = 190;
const T0 = 1_800_000_000 - (1_800_000_000 % 60);

/** `minutes` of a made-up workout: `bpmAt(minute)` for every 10 s and `stepsAt(minute)` for each minute. */
function trace(minutes: number, bpmAt: (m: number, sec: number) => number, stepsAt: (m: number) => number) {
  const hr = [];
  const steps = [];
  for (let m = 0; m < minutes; m++) {
    for (let s = 0; s < 60; s += 10) hr.push({ ts: T0 + m * 60 + s, bpm: bpmAt(m, s) });
    steps.push({ ts: T0 + m * 60, steps: stepsAt(m) });
  }
  return { hr, steps, start: T0, end: T0 + minutes * 60 };
}
const sig = (t: ReturnType<typeof trace>): Signature => signatureOf(t.hr, t.steps, t.start, t.end, REST, MAX)!;

// Racket play: games of six minutes with a two-minute break, rallies and gaps in the steps. `lift` and `pace` vary the person's sessions.
const RALLY = [100, 30, 90, 45, 110, 20, 80, 55];
const racket = (minutes = 50, lift = 0, pace = 1) =>
  sig(trace(minutes, (m) => (m % 8 < 6 ? 150 + lift + (m % 3) : 120 + lift), (m) => (m % 8 < 6 ? Math.round(RALLY[m % 8] * pace) : 10)));
const running = (minutes = 40) => sig(trace(minutes, (m) => 160 + (m % 3), (m) => 165 + (m % 4)));
const walking = (minutes = 40) => sig(trace(minutes, (m) => 100 + (m % 3), (m) => 105 + (m % 5)));
const cycling = (minutes = 45) => sig(trace(minutes, (m) => 140 + (m % 3), () => 0));
const strength = (minutes = 50) => sig(trace(minutes, (m) => (Math.floor(m / 3) % 2 ? 100 : 130), () => 5));
const yoga = (minutes = 40) => sig(trace(minutes, (m) => 80 + (m % 3), () => 0));

describe("signatureOf", () => {
  it("reads steady running as all on foot at a runner's cadence, with no stop and go", () => {
    expect(running()).toMatchObject({ min: 40, foot: 1, cad: 167 });
    expect(running().stop).toBeLessThan(0.1);
  });

  it("reads racket play as part on foot, stop-and-go, in surges", () => {
    const s = racket();
    expect(s.foot).toBeGreaterThan(0.3);
    expect(s.foot).toBeLessThan(0.7);
    expect(s.stop).toBeGreaterThanOrEqual(0.5);
    expect(s.surges).toBeGreaterThanOrEqual(1);
  });

  it("has none with under eight minutes of heart rate, a window outside the samples, or no reserve", () => {
    const t = trace(5, () => 140, () => 0);
    expect(signatureOf(t.hr, t.steps, t.start, t.end, REST, MAX)).toBeNull();
    const u = trace(30, () => 140, () => 0);
    expect(signatureOf(u.hr, u.steps, u.start + 86_400, u.end + 86_400, REST, MAX)).toBeNull();
    expect(signatureOf(u.hr, u.steps, u.start, u.end, 150, 160)).toBeNull();
  });

  it("counts a minute's steps once even when they come as several rows", () => {
    const t = trace(20, () => 140, () => 0);
    const steps = [{ ts: T0 + 600, steps: 30 }, { ts: T0 + 600, steps: 30 }];
    expect(signatureOf(t.hr, steps, t.start, t.end, REST, MAX)!.spm).toBe(3);
  });
});

describe("familyScores", () => {
  const best = (s: Signature) => familyScores(s)[0]?.family;
  it("names the family each pattern fits", () => {
    expect(best(running())).toBe("foot");
    expect(best(walking())).toBe("foot");
    expect(best(racket())).toBe("racket");
    expect(best(cycling())).toBe("cycle");
    expect(best(strength())).toBe("gym");
    expect(best(yoga())).toBe("mind");
  });

  it("does not call a steady run racket play, or racket play a bike ride", () => {
    expect(familyScores(running()).some((f) => f.family === "racket")).toBe(false);
    expect(familyScores(racket()).some((f) => f.family === "cycle")).toBe(false);
  });
});

describe("guessSport without history", () => {
  it("names the family, never the sport, and puts the usual sports first", () => {
    const g = guessSport(racket(), []);
    expect(g).toMatchObject({ family: "racket", sport: null, basis: "pattern" });
    expect(g.likely).toEqual(["badminton", "tennis", "tableTennis", "squash"]);
  });

  it("tells running from walking by cadence, and a bike from a mat", () => {
    expect(guessSport(running(), []).likely[0]).toBe("run");
    expect(guessSport(walking(), []).likely[0]).toBe("walk");
    expect(guessSport(cycling(), []).likely[0]).toBe("cycle");
    expect(guessSport(yoga(), []).family).toBe("mind");
  });

  it("says nothing when the pattern fits no family, or there is no signature", () => {
    const vague: Signature = { min: 30, hrr: 0.45, swing: 0.06, surges: 0.5, foot: 0.4, cad: 90, spm: 40, stop: 0.3 };
    expect(guessSport(vague, [])).toEqual({ family: null, sport: null, likely: [], basis: "none" });
    expect(guessSport(null, [])).toEqual({ family: null, sport: null, likely: [], basis: "none" });
  });
});

describe("guessSport with the person's own history", () => {
  const badminton = (lift: number, pace: number): Labelled => ({ sport: "badminton", sig: racket(50, lift, pace) });
  // Tennis for this person: longer, a gentler pulse, far more standing.
  const tennis = (n: number): Labelled => ({ sport: "tennis", sig: sig(trace(80 + n, (m) => (m % 10 < 7 ? 128 + (m % 3) : 105), (m) => (m % 10 < 7 ? [90, 15, 12, 80, 10, 14, 70][m % 7] : 5))) });

  it("names the sport only when three close workouts agree", () => {
    const history = [badminton(0, 1), badminton(2, 0.95), badminton(-2, 1.05), badminton(1, 1), tennis(0), tennis(5)];
    const g = guessSport(racket(48, 1, 1), history);
    expect(g).toMatchObject({ family: "racket", sport: "badminton", basis: "history" });
    expect(g.likely[0]).toBe("badminton");
  });

  it("keeps to the family when only two workouts are close", () => {
    const g = guessSport(racket(), [badminton(0, 1), badminton(2, 1), tennis(0), tennis(5), tennis(9)]);
    expect(g.sport).toBeNull();
    expect(g).toMatchObject({ family: "racket", basis: "pattern" });
    expect(g.likely[0]).toBe("badminton"); // the nearest two lead the list
  });

  it("puts the sports this person does first, and never names one they have not done", () => {
    const g = guessSport(racket(), [{ sport: "squash", sig: running() }, { sport: "squash", sig: running() }, { sport: "squash", sig: running() }]);
    expect(g.sport).toBeNull();
    expect(g.likely).toEqual(expect.arrayContaining(["badminton"]));
    const own = guessSport(racket(), [{ sport: "squash", sig: tennis(0).sig }, { sport: "squash", sig: tennis(3).sig }]);
    expect(own.likely[0]).toBe("squash");
  });

  it("ignores the generic 'other', which labels nothing", () => {
    const history: Labelled[] = Array.from({ length: 5 }, () => ({ sport: "other", sig: racket() }));
    expect(guessSport(racket(), history)).toMatchObject({ sport: null, basis: "pattern" });
  });

  it("is not fooled by a far-off workout of the same sport", () => {
    const g = guessSport(running(), [badminton(0, 1), badminton(0, 1), badminton(0, 1)]);
    expect(g.sport).toBeNull();
    expect(g.family).toBe("foot");
  });
});

describe("distance", () => {
  it("is zero for the same signature and grows with the difference", () => {
    const a = racket();
    expect(distance(a, a)).toBe(0);
    expect(distance(a, racket(50, 6))).toBeGreaterThan(0);
    expect(distance(a, running())).toBeGreaterThan(distance(a, racket(50, 3)));
  });

  it("counts a 10 and a 90 minute session as far apart, a 40 and a 50 as near", () => {
    const a = { ...racket(), min: 40 };
    expect(distance(a, { ...a, min: 50 })).toBeLessThan(0.5);
    expect(distance(a, { ...a, min: 90 })).toBeGreaterThan(1.2);
  });
});
