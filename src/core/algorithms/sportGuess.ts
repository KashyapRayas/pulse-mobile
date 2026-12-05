// Which sport a stretch of heart rate and steps was. A wrist cannot tell badminton from tennis, so this is honest about
// what it can say, in two layers (docs/features/workout-types.md):
//   1. The window's signature (below), put through family rules: steady running, walking, steady cardio with no steps (a
//      bike, a rower), stop-and-go racket or court play, sets of strength work, quiet mind-body work. A family is named
//      only when the pattern clearly fits it.
//   2. The person's own history: every workout Health Connect labelled has a signature, and the nearest ones vote. One
//      sport is named only when at least `minNeighbours` past workouts are close and agree; otherwise the guess is the
//      family with its sports ordered by how often this person does them.
// No words here (src/core): the screens turn the keys into text.
import type { HrSample } from "@/core/scoring/types";
import { sportByKey, type SportFamily, type SportKey } from "./sports";

/** What the window looked like, in numbers that do not depend on the person's fitness. */
export type Signature = {
  /** Minutes with heart rate. */
  min: number;
  /** Average share of the heart-rate reserve (0 at rest, 1 at max). */
  hrr: number;
  /** How much the minute-by-minute heart rate moves, in shares of the reserve (its standard deviation). */
  swing: number;
  /** Quick rises of 12 % of the reserve or more, per 10 minutes: rallies, sets, intervals. */
  surges: number;
  /** The share of minutes spent on foot (60 steps a minute or more). */
  foot: number;
  /** Median steps a minute over the minutes on foot; 0 with none. */
  cad: number;
  /** Mean steps a minute over the whole window. */
  spm: number;
  /** Stop-and-go: how much steps a minute vary across the window (their coefficient of variation); 0 with almost no steps. */
  stop: number;
};

export const guessConfig = {
  /** A minute with this many steps is on foot (autoWorkout.ts footCadence). */
  footCadence: 60,
  /** A window needs this many minutes of heart rate to have a signature. */
  minMinutes: 8,
  /** A rise this share of the reserve over the 3 minutes before counts as a surge. */
  surgeRise: 0.12,
  /** Minutes before another surge can count. */
  surgeCooldown: 2,
  /** Family rules name a family at this score or more. */
  familyScore: 0.6,
  /** The nearest past workouts looked at, and the farthest (in scaled units) that count as close. */
  k: 5,
  closeDistance: 2,
  /** A sport is named from history with this many close workouts agreeing on at least this share of the vote. */
  minNeighbours: 3,
  agree: 0.6,
};

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/**
 * The signature of [start, end] (unix seconds): `hr` are the samples, `steps` per minute (`ts` the minute's start). Null
 * with too little heart rate, or no usable reserve (`maxHr` at or under `restingHr`).
 */
export function signatureOf(
  hr: readonly HrSample[],
  steps: readonly { ts: number; steps: number }[],
  start: number,
  end: number,
  restingHr: number,
  maxHr: number,
): Signature | null {
  const reserve = maxHr - restingHr;
  if (!(reserve > 20)) return null;
  const { footCadence, minMinutes, surgeRise, surgeCooldown } = guessConfig;
  const perMinute = new Map<number, { sum: number; n: number }>();
  for (const s of hr) {
    if (s.ts < start || s.ts > end) continue;
    const m = Math.floor(s.ts / 60);
    const cell = perMinute.get(m) ?? { sum: 0, n: 0 };
    cell.sum += s.bpm;
    cell.n++;
    perMinute.set(m, cell);
  }
  const minutes = [...perMinute.keys()].sort((a, b) => a - b);
  if (minutes.length < minMinutes) return null;
  const bpm = minutes.map((m) => perMinute.get(m)!.sum / perMinute.get(m)!.n);
  const mean = bpm.reduce((a, b) => a + b, 0) / bpm.length;
  const sd = Math.sqrt(bpm.reduce((a, b) => a + (b - mean) ** 2, 0) / bpm.length);

  // A surge: this minute's heart rate is `surgeRise` of the reserve above the mean of the 3 minutes before it.
  let surges = 0;
  let last = -Infinity;
  for (let i = 3; i < bpm.length; i++) {
    const before = (bpm[i - 1] + bpm[i - 2] + bpm[i - 3]) / 3;
    if (bpm[i] - before >= surgeRise * reserve && minutes[i] - last > surgeCooldown) {
      surges++;
      last = minutes[i];
    }
  }

  const stepAt = new Map<number, number>();
  for (const s of steps) stepAt.set(Math.floor(s.ts / 60), (stepAt.get(Math.floor(s.ts / 60)) ?? 0) + s.steps);
  const perMin = minutes.map((m) => stepAt.get(m) ?? 0);
  const onFoot = perMin.filter((v) => v >= footCadence);
  const spm = perMin.reduce((a, b) => a + b, 0) / perMin.length;
  const stepSd = Math.sqrt(perMin.reduce((a, b) => a + (b - spm) ** 2, 0) / perMin.length);
  return {
    min: minutes.length,
    hrr: round((mean - restingHr) / reserve, 2),
    swing: round(sd / reserve, 3),
    surges: round((surges / minutes.length) * 10, 1),
    foot: round(onFoot.length / perMin.length, 2),
    cad: onFoot.length ? Math.round(median(onFoot)) : 0,
    spm: Math.round(spm),
    stop: spm >= 5 ? round(stepSd / spm, 2) : 0,
  };
}

export type SportGuess = {
  /** The family the pattern fits, or null when it fits none clearly. */
  family: SportFamily | null;
  /** One sport, named only when the person's own history backs it. */
  sport: SportKey | null;
  /** Likely sports, best first (at most four). */
  likely: SportKey[];
  basis: "history" | "pattern" | "none";
};

/** A past workout whose sport Health Connect (or the person) named, with how it looked. */
export type Labelled = { sport: SportKey; sig: Signature };

type Scored = { family: SportFamily; score: number };

/** How well a signature fits each family, best first, above zero only. */
export function familyScores(s: Signature): Scored[] {
  const quiet = s.foot < 0.15 && s.spm < 30; // nothing on foot: a bike, a rower, a bench, a mat, a pool
  const out: Scored[] = [];
  const add = (family: SportFamily, score: number) => score > 0 && out.push({ family, score: Math.min(1, score) });

  // Steady on foot: most minutes walking or running, at an even pace.
  if (s.foot >= 0.7 && s.stop < 0.45) add("foot", 0.9);
  else if (s.foot >= 0.55 && s.stop < 0.6) add("foot", 0.65);

  // Stop-and-go with steps: rallies and points. Racket play stands about as much as it moves; team play mostly runs.
  const stopGo = s.stop >= 0.5 && s.surges >= 1 && s.hrr >= 0.4 && s.hrr <= 0.95 && s.swing >= 0.05;
  if (stopGo && s.foot >= 0.25 && s.min >= 12 && s.min <= 150) add("racket", s.foot <= 0.75 ? 0.75 : 0.45);
  if (stopGo && s.foot >= 0.6 && s.min >= 30) add("team", s.foot > 0.75 ? 0.75 : 0.6);

  // Steady cardio with no steps: even heart rate, well up.
  if (quiet && s.hrr >= 0.4 && s.swing < 0.09 && s.surges < 1.2) add("cycle", 0.8);

  // Sets: no steps, the heart rate climbing and falling, moderate on the whole.
  if (s.spm < 40 && s.hrr >= 0.3 && s.hrr <= 0.8 && (s.swing >= 0.07 || s.surges >= 1) && s.min >= 20) add("gym", s.hrr >= 0.7 ? 0.7 : 0.65);

  // Quiet: low and even, no steps.
  if (quiet && s.hrr < 0.4 && s.swing < 0.08) add("mind", 0.65);

  return out.sort((a, b) => b.score - a.score);
}

/** The sports of a family, most common first. */
const FAMILY_ORDER: Partial<Record<SportFamily, readonly SportKey[]>> = {
  racket: ["badminton", "tennis", "tableTennis", "squash", "padel", "pickleball", "racquetball"],
  team: ["basketball", "soccer", "volleyball", "handball", "rugby", "baseball", "cricket", "iceHockey", "frisbee"],
  cycle: ["cycle", "spin", "row", "elliptical"],
  gym: ["strength", "weights", "hiit", "calisthenics", "bootcamp", "gymClass"],
  mind: ["yoga", "pilates", "stretching", "breathing"],
};

/** Walking, running or hiking from the cadence and how long it went on. */
function footSports(s: Signature): SportKey[] {
  if (s.cad >= 140) return ["run", "treadmill"];
  if (s.min >= 60 && s.hrr >= 0.45) return ["hike", "walk"];
  return ["walk", "hike"];
}

/** The signature scaled so one unit is a difference worth noticing: the distance between two workouts is in these. */
const SCALE: { [K in keyof Signature]: number } = { min: 0, hrr: 0.15, swing: 0.05, surges: 1.5, foot: 0.25, cad: 30, spm: 25, stop: 0.35 };

/** Distance between two signatures: length counts as a ratio (a 40 and a 50 minute session are alike, a 10 and a 90 are not). */
export function distance(a: Signature, b: Signature): number {
  let sum = 0;
  for (const k of ["hrr", "swing", "surges", "foot", "cad", "spm", "stop"] as const) sum += ((a[k] - b[k]) / SCALE[k]) ** 2;
  sum += (Math.log(a.min / b.min) / 0.6) ** 2;
  return Math.sqrt(sum);
}

/**
 * The guess for a window. `history` is every labelled workout (the generic "other" never counts: it says nothing).
 * Never names a sport the person has not done and had labelled.
 */
export function guessSport(sig: Signature | null, history: readonly Labelled[]): SportGuess {
  const { k, closeDistance, minNeighbours, agree, familyScore } = guessConfig;
  const labelled = history.filter((h) => h.sport !== "other");
  const used = new Map<SportKey, number>();
  for (const h of labelled) used.set(h.sport, (used.get(h.sport) ?? 0) + 1);
  const byUse = (xs: readonly SportKey[]) => [...xs].sort((a, b) => (used.get(b) ?? 0) - (used.get(a) ?? 0));

  if (!sig) return { family: null, sport: null, likely: byUse([...used.keys()]).slice(0, 3), basis: "none" };

  const rules = familyScores(sig);
  const top = rules[0] && rules[0].score >= familyScore ? rules[0] : null;

  // Layer 2: the nearest labelled workouts.
  const near = labelled
    .map((h) => ({ sport: h.sport, d: distance(sig, h.sig) }))
    .filter((n) => n.d <= closeDistance)
    .sort((a, b) => a.d - b.d)
    .slice(0, k);
  const votes = new Map<SportKey, number>();
  let total = 0;
  for (const n of near) {
    const w = 1 / (0.25 + n.d);
    votes.set(n.sport, (votes.get(n.sport) ?? 0) + w);
    total += w;
  }
  const ranked = [...votes.entries()].sort((a, b) => b[1] - a[1]);
  const [lead] = ranked;
  const count = lead ? near.filter((n) => n.sport === lead[0]).length : 0;
  if (lead && near.length >= minNeighbours && count >= minNeighbours && lead[1] / total >= agree) {
    const sport = lead[0];
    const family = sportByKey(sport).family;
    return { family, sport, likely: dedupe([sport, ...ranked.map(([s]) => s)]).slice(0, 4), basis: "history" };
  }

  if (!top) return { family: null, sport: null, likely: dedupe([...ranked.map(([s]) => s), ...byUse([...used.keys()])]).slice(0, 3), basis: "none" };

  // Layer 1 only: the family, with its sports in the order this person does them, then the usual order.
  const usual = top.family === "foot" ? footSports(sig) : (FAMILY_ORDER[top.family] ?? []);
  const own = byUse([...used.keys()].filter((s) => sportByKey(s).family === top.family));
  const near2 = ranked.map(([s]) => s).filter((s) => sportByKey(s).family === top.family);
  return { family: top.family, sport: null, likely: dedupe([...near2, ...own, ...usual]).slice(0, 4), basis: "pattern" };
}

const dedupe = <T,>(xs: readonly T[]): T[] => [...new Set(xs)];
