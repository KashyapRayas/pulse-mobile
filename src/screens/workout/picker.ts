// The sport picker's rules (docs/features/workout-design.md): every sport A-Z, matched by name, and the sports this
// person recorded most recently (the recorder's history, newest first, without the ones logged by hand).
import type { RecordedWorkout, WorkoutType } from "@/live/workout";

/** Every sport of `types`, A-Z by the name the screen prints. */
export function sortedTypes<T extends string>(types: readonly T[], nameOf: (t: T) => string): T[] {
  return [...types].sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}

/** Whether a sport matches what was typed: case does not matter, spaces at either end are dropped, and an empty query matches all. */
export function matchesQuery(name: string, query: string): boolean {
  return name.toLowerCase().includes(query.trim().toLowerCase());
}

/** The sports of the last workouts, newest first and once each: the picker's "Most recent". */
export function recentTypes(history: readonly Pick<RecordedWorkout, "type" | "manual">[], limit = 4): WorkoutType[] {
  const seen = new Set<WorkoutType>();
  for (const w of history) {
    if (w.manual || seen.has(w.type)) continue;
    seen.add(w.type);
    if (seen.size === limit) break;
  }
  return [...seen];
}
