import { describe, expect, it } from "vitest";
import { none, ok } from "@/queries/common";
import type { ActivitiesVM } from "@/queries/types";
import { activitySummary, workoutsOf } from "./summary";

type Item = ActivitiesVM["groups"][number]["items"][number];

const MIN = 60_000;
const workout = (id: string, minutes: number, strain: number | null): Item => ({
  kind: "activity",
  id,
  day: "2026-05-01",
  name: "Run",
  activityKind: "run",
  sport: "run",
  strain: strain === null ? none<number>("band_not_worn") : ok(strain),
  start: 0,
  end: minutes * MIN,
  distanceKm: null,
  paceS: null,
} as Item);
const night = (id: string): Item => ({ kind: "sleep", id, day: "2026-05-01", minutes: 450, start: 0, end: 480 * MIN });
const nap = (id: string): Item => ({ kind: "nap", id, day: "2026-05-01", minutes: 30, start: 0, end: 40 * MIN });

describe("activitySummary", () => {
  it("counts only workouts: 8 workouts among 30 nights and 3 naps read as 8, not 41", () => {
    const items = [
      ...Array.from({ length: 8 }, (_, i) => workout(`w${i}`, 45, 40)),
      ...Array.from({ length: 30 }, (_, i) => night(`s${i}`)),
      ...Array.from({ length: 3 }, (_, i) => nap(`n${i}`)),
    ];
    const s = activitySummary(items);
    expect(s.count).toBe(8);
    expect(s.minutes).toBe(8 * 45);
    expect(s.avgStrain).toBe(40);
  });

  it("a window with sleep and no workouts has no workouts to summarise", () => {
    const items = [night("s1"), night("s2"), nap("n1")];
    expect(workoutsOf(items)).toEqual([]);
    expect(activitySummary(items)).toEqual({ count: 0, minutes: 0, avgStrain: null });
  });

  it("averages Strain over the workouts that have one, and is null when none does", () => {
    expect(activitySummary([workout("a", 30, 20), workout("b", 30, 40), workout("c", 30, null)]).avgStrain).toBe(30);
    expect(activitySummary([workout("a", 30, null)]).avgStrain).toBeNull();
  });
});
