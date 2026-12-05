// Mobile: the workouts Health Connect (or the person) labelled, each with how its heart rate and steps looked, for
// guessing the sport of a window nobody labelled (src/core/algorithms/sportGuess.ts). Pulse-only, so the halo copies stay
// comparable.
import type { Labelled, Signature } from "@/core/algorithms/sportGuess";
import { sportOfHc } from "@/core/algorithms/sports";
import type { Store } from "@/data/store";
import { addDays } from "@/lib/time";

/** How far back the guess looks: the history Pulse keeps. */
export const SPORT_HISTORY_DAYS = 180;

/** The labelled workouts of the `SPORT_HISTORY_DAYS` ending on `today`. A workout with no signature (too little heart rate) is left out. */
export async function sportHistory(store: Pick<Store, "scoresIn" | "allExercises">, today: string): Promise<Labelled[]> {
  const [rows, exercises] = await Promise.all([store.scoresIn({ from: addDays(today, -SPORT_HISTORY_DAYS), to: today }), store.allExercises()]);
  const sigs = new Map<string, Signature>();
  for (const r of rows) for (const a of r.activities ?? []) if (a.sig) sigs.set(a.id, a.sig);
  return exercises.flatMap((e) => {
    const sig = sigs.get(e.id);
    return sig ? [{ sport: sportOfHc(e.type).key, sig }] : [];
  });
}
