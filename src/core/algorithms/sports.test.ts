import { describe, expect, it } from "vitest";
import { ExerciseType, type ExerciseTypeName } from "@/health/import";
import { isSportKey, SPORT_FAMILIES, sportByKey, sportOfHc, SPORTS, sportsByFamily } from "./sports";

describe("the sport catalogue", () => {
  it("has unique keys, and every code is the import's code for that Health Connect type", () => {
    expect(new Set(SPORTS.map((x) => x.key)).size).toBe(SPORTS.length);
    for (const x of SPORTS) expect(x.code, x.key).toBe(ExerciseType[x.hc]);
  });

  it("keeps the keys the log form stored before", () => {
    for (const k of ["walk", "run", "cycle", "strength", "hiit", "weights", "yoga", "pilates", "swim", "hike", "row", "elliptical", "stairs", "tennis", "soccer", "dance", "climb", "other"]) {
      expect(isSportKey(k), k).toBe(true);
    }
  });

  it("saves the codes the log form saved before", () => {
    const was = { walk: 79, run: 56, cycle: 8, strength: 70, hiit: 36, weights: 81, yoga: 83, pilates: 48, swim: 74, hike: 37, row: 54, elliptical: 25, stairs: 68, tennis: 76, soccer: 64, dance: 16, climb: 51, other: 0 };
    for (const [k, code] of Object.entries(was)) expect(SPORTS.find((x) => x.key === k)!.code, k).toBe(code);
  });

  it("lists the racket sports Health Connect has, and padel and pickleball as tennis under their own name", () => {
    const racket = SPORTS.filter((x) => x.family === "racket").map((x) => x.key);
    expect(racket).toEqual(expect.arrayContaining(["badminton", "tennis", "squash", "racquetball", "tableTennis", "padel", "pickleball"]));
    expect(sportByKey("padel")).toMatchObject({ hc: "TENNIS", alias: true });
  });

  it("only an alias shares a Health Connect type with another sport", () => {
    const seen = new Map<string, string>();
    for (const x of SPORTS) {
      if (x.alias) continue;
      expect(seen.get(x.hc), `${x.key} repeats ${x.hc}`).toBeUndefined();
      seen.set(x.hc, x.key);
    }
  });

  it("names every Health Connect exercise type: a real sport, never a gap", () => {
    for (const name of Object.keys(ExerciseType) as ExerciseTypeName[]) {
      const sport = sportOfHc(name);
      expect(sport, name).toBeDefined();
      if (name !== "OTHER_WORKOUT") expect(sport.key === "other", `${name} reads as other`).toBe(false);
    }
  });

  it("reads a racket-sport session as its sport and a single lift as strength", () => {
    expect(sportOfHc("BADMINTON").key).toBe("badminton");
    expect(sportOfHc("TENNIS").key).toBe("tennis");
    expect(sportOfHc("DEADLIFT").key).toBe("strength");
    expect(sportOfHc("NOT_A_TYPE").key).toBe("other");
  });

  it("groups every sport once, in the families' order", () => {
    const groups = sportsByFamily();
    expect(groups.flatMap((g) => g.sports).length).toBe(SPORTS.length);
    expect(groups.map((g) => g.family)).toEqual(SPORT_FAMILIES.filter((f) => SPORTS.some((x) => x.family === f)));
  });

  it("maps to the recorder's six: only those get their own type", () => {
    expect(sportByKey("badminton").recorder).toBe("other");
    expect(sportByKey("weights").recorder).toBe("strength");
    expect(sportByKey("treadmill").recorder).toBe("run");
  });
});
