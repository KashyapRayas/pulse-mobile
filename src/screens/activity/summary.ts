import type { ActivitiesVM } from "@/queries/types";

type Item = ActivitiesVM["groups"][number]["items"][number];
export type Workout = Extract<Item, { kind: "activity" }>;

/** The workouts among a day list's items: the list also carries each night's sleep and naps, which are not activities. */
export const workoutsOf = (items: readonly Item[]): Workout[] => items.filter((a): a is Workout => a.kind === "activity");

/**
 * The Activities page's "Last N days" card: how many workouts, their total time and their average Strain. Sleep and
 * naps are listed beside the workouts but are not counted in any of the three (a month of nights would add about thirty
 * "activities" and some 240 hours). Average Strain is over the workouts that have one; `null` when none does, so the
 * card shows the reason's dash rather than a 0.
 */
export function activitySummary(items: readonly Item[]): { count: number; minutes: number; avgStrain: number | null } {
  const workouts = workoutsOf(items);
  const minutes = workouts.reduce((m, a) => m + (a.end - a.start) / 60_000, 0);
  const strains = workouts.flatMap((a) => (a.strain.value === null ? [] : [a.strain.value]));
  return { count: workouts.length, minutes, avgStrain: strains.length ? strains.reduce((a, b) => a + b, 0) / strains.length : null };
}
