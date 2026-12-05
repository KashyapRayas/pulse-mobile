// The sport picker's rules (docs/features/workout-design.md, docs/features/workout-types.md): the sports grouped by
// family and A-Z within each, matched by name, and the sports this person recorded most recently (the recorder's
// history, newest first).
import { sportsByFamily, type SportFamily, type SportKey } from "@/core/algorithms/sports";
import { sportOf, type RecordedWorkout } from "@/live/workout";

/** Every sport of `types`, A-Z by the name the screen prints. */
export function sortedTypes<T extends string>(types: readonly T[], nameOf: (t: T) => string): T[] {
  return [...types].sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}

/** Whether a sport matches what was typed: case does not matter, spaces at either end are dropped, and an empty query matches all. */
export function matchesQuery(name: string, query: string): boolean {
  return name.toLowerCase().includes(query.trim().toLowerCase());
}

/** The sports that match `query`, grouped by family in the families' order and A-Z in each; a family with none is left out. */
export function groupedSports(nameOf: (k: SportKey) => string, query = ""): { family: SportFamily; sports: SportKey[] }[] {
  return sportsByFamily()
    .map((g) => ({ family: g.family, sports: sortedTypes(g.sports.map((x) => x.key).filter((k) => matchesQuery(nameOf(k), query)), nameOf) }))
    .filter((g) => g.sports.length > 0);
}

/**
 * The sports of the last workouts, newest first and once each: the picker's "Most recent". Workouts logged by hand were
 * never recorded with the band, so the recorder's picker leaves them out; the log form's keeps them.
 */
export function recentTypes(history: readonly Pick<RecordedWorkout, "type" | "sport" | "manual">[], limit = 4, withManual = false): SportKey[] {
  const seen = new Set<SportKey>();
  for (const w of history) {
    if ((w.manual && !withManual) || seen.has(sportOf(w))) continue;
    seen.add(sportOf(w));
    if (seen.size === limit) break;
  }
  return [...seen];
}
