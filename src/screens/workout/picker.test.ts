import { describe, expect, it } from "vitest";
import type { RecordedWorkout, WorkoutType } from "@/live/workout";
import { groupedSports, matchesQuery, recentTypes, sortedTypes } from "./picker";

const NAMES: Record<WorkoutType, string> = {
  walk: "Walking",
  run: "Running",
  cycle: "Cycling",
  strength: "Strength",
  hiit: "HIIT",
  other: "Other workout",
};
const nameOf = (t: WorkoutType) => NAMES[t];

const workout = (type: WorkoutType, manual = false) => ({ type, manual: manual ? (true as const) : undefined });

describe("sortedTypes", () => {
  it("puts every sport A-Z by the name the screen prints, without touching the input", () => {
    const types: WorkoutType[] = ["walk", "run", "cycle", "strength", "hiit", "other"];
    expect(sortedTypes(types, nameOf)).toEqual(["cycle", "hiit", "other", "run", "strength", "walk"]);
    expect(types).toEqual(["walk", "run", "cycle", "strength", "hiit", "other"]);
  });
});

describe("matchesQuery", () => {
  it("matches a part of the name whatever the case, and everything when nothing is typed", () => {
    expect(matchesQuery("Walking", "walk")).toBe(true);
    expect(matchesQuery("Walking", "WALK")).toBe(true);
    expect(matchesQuery("Other workout", "WORK")).toBe(true);
    expect(matchesQuery("Walking", "ride")).toBe(false);
    expect(matchesQuery("Walking", "")).toBe(true);
    expect(matchesQuery("Walking", "   ")).toBe(true);
  });

  it("ignores spaces at either end of the query", () => {
    expect(matchesQuery("Walking", " king ")).toBe(true);
  });
});

describe("groupedSports", () => {
  const nameOf = (k: string) => ({ badminton: "Badminton", tennis: "Tennis", padel: "Padel", run: "Running", walk: "Walking" })[k as "run"] ?? k;
  it("groups by family in the families' order and A-Z inside a group", () => {
    const racket = groupedSports(nameOf).find((g) => g.family === "racket")!;
    expect(racket.sports.slice(0, 3)).toEqual(["badminton", "padel", "pickleball"].sort((a, b) => nameOf(a).localeCompare(nameOf(b))));
    expect(groupedSports(nameOf)[0].family).toBe("foot");
  });
  it("keeps only the matches, and drops a family with none", () => {
    expect(groupedSports(nameOf, "bad")).toEqual([{ family: "racket", sports: ["badminton"] }]);
    expect(groupedSports(nameOf, "zzzz")).toEqual([]);
  });
});

describe("recentTypes", () => {
  it("takes the sports of the last workouts once each, newest first", () => {
    const history = [workout("run"), workout("strength"), workout("run"), workout("walk")] as Pick<RecordedWorkout, "type" | "manual">[];
    expect(recentTypes(history)).toEqual(["run", "strength", "walk"]);
  });

  it("reads the sport picked, not the recorder's type it rode on", () => {
    expect(recentTypes([{ type: "other", sport: "badminton" }, { type: "other" }])).toEqual(["badminton", "other"]);
  });

  it("skips workouts logged by hand, which were never recorded with the band, unless asked", () => {
    expect(recentTypes([workout("cycle", true), workout("walk")])).toEqual(["walk"]);
    expect(recentTypes([workout("cycle", true), workout("walk")], 4, true)).toEqual(["cycle", "walk"]);
  });

  it("keeps four at most", () => {
    const history = [workout("run"), workout("walk"), workout("cycle"), workout("strength"), workout("hiit")];
    expect(recentTypes(history)).toEqual(["run", "walk", "cycle", "strength"]);
  });

  it("is empty without history", () => {
    expect(recentTypes([])).toEqual([]);
  });
});
