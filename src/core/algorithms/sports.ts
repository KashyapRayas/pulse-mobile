// The sports Pulse knows: what the recorder and the log form offer, how a Health Connect exercise type is named and
// drawn, and what a sport saves as. Pure data, no words: the screens print `workouts:sports.<key>` (no copy in
// src/core). Every Health Connect exercise type maps to a sport (`sportOfHc`), so an imported workout is never a generic
// "Workout" while Health Connect knows what it was.
import type { ExerciseTypeName } from "@/health/import";

/** The family groups the picker and (with the glyph) the activity rows. */
export const SPORT_FAMILIES = ["foot", "cycle", "gym", "mind", "racket", "team", "combat", "water", "winter", "outdoor", "other"] as const;
export type SportFamily = (typeof SPORT_FAMILIES)[number];

/** The glyph keys (ui/icons.ts draws them). */
export type SportGlyph =
  | "run" | "walk" | "mountain" | "bike" | "dumbbell" | "zap" | "stretch" | "flower" | "heart" | "music" | "racket" | "ball"
  | "rugby" | "fist" | "swords" | "swim" | "sail" | "snow" | "ski" | "flag" | "access" | "timer" | "activity";

/** The recorder's own six (the native module's `type`); every other sport records as "other". */
export type RecorderType = "walk" | "run" | "cycle" | "strength" | "hiit" | "other";

export type Sport<K extends string = string> = {
  key: K;
  /** Health Connect's exercise type it is saved with. */
  hc: ExerciseTypeName;
  /** That type's numeric code (androidx ExerciseSessionRecord); sports.test.ts checks it against the import's table. */
  code: number;
  family: SportFamily;
  glyph: SportGlyph;
  recorder: RecorderType;
  /** Health Connect has no code of its own for it: it saves as the nearest type, and the sport's name is the session title. */
  alias?: true;
};

const s = <K extends string>(key: K, hc: ExerciseTypeName, code: number, family: SportFamily, glyph: SportGlyph, recorder: RecorderType = "other", alias?: true): Sport<K> =>
  ({ key, hc, code, family, glyph, recorder, ...(alias && { alias }) });

/** The pickable sports. The keys the log form offered before (walk … other) are stored on sessions: keep them. */
export const SPORTS = [
  // On foot
  s("walk", "WALKING", 79, "foot", "walk", "walk"),
  s("run", "RUNNING", 56, "foot", "run", "run"),
  s("treadmill", "RUNNING_TREADMILL", 57, "foot", "run", "run"),
  s("hike", "HIKING", 37, "foot", "mountain", "walk"),
  // Cycling
  s("cycle", "BIKING", 8, "cycle", "bike", "cycle"),
  s("spin", "BIKING_STATIONARY", 9, "cycle", "bike", "cycle"),
  // Gym
  s("strength", "STRENGTH_TRAINING", 70, "gym", "dumbbell", "strength"),
  s("weights", "WEIGHTLIFTING", 81, "gym", "dumbbell", "strength"),
  s("calisthenics", "CALISTHENICS", 13, "gym", "dumbbell", "strength"),
  s("hiit", "HIGH_INTENSITY_INTERVAL_TRAINING", 36, "gym", "zap", "hiit"),
  s("bootcamp", "BOOT_CAMP", 10, "gym", "zap", "hiit"),
  s("gymClass", "EXERCISE_CLASS", 26, "gym", "timer"),
  s("jumpRope", "JUMP_ROPE", 41, "gym", "activity"),
  s("elliptical", "ELLIPTICAL", 25, "gym", "activity"),
  s("stairs", "STAIR_CLIMBING", 68, "gym", "walk"),
  s("stairMachine", "STAIR_CLIMBING_MACHINE", 69, "gym", "walk"),
  s("row", "ROWING_MACHINE", 54, "gym", "activity"),
  s("stretching", "STRETCHING", 71, "gym", "stretch"),
  // Mind and body
  s("yoga", "YOGA", 83, "mind", "flower"),
  s("pilates", "PILATES", 48, "mind", "flower"),
  s("breathing", "GUIDED_BREATHING", 33, "mind", "heart"),
  s("gymnastics", "GYMNASTICS", 34, "mind", "stretch"),
  s("dance", "DANCING", 16, "mind", "music"),
  // Racket sports
  s("badminton", "BADMINTON", 2, "racket", "racket"),
  s("tennis", "TENNIS", 76, "racket", "racket"),
  s("squash", "SQUASH", 66, "racket", "racket"),
  s("racquetball", "RACQUETBALL", 50, "racket", "racket"),
  s("tableTennis", "TABLE_TENNIS", 75, "racket", "racket"),
  s("padel", "TENNIS", 76, "racket", "racket", "other", true),
  s("pickleball", "TENNIS", 76, "racket", "racket", "other", true),
  // Team and court sports
  s("basketball", "BASKETBALL", 5, "team", "ball"),
  s("soccer", "SOCCER", 64, "team", "ball"),
  s("volleyball", "VOLLEYBALL", 78, "team", "ball"),
  s("handball", "HANDBALL", 35, "team", "ball"),
  s("rugby", "RUGBY", 55, "team", "rugby"),
  s("americanFootball", "FOOTBALL_AMERICAN", 28, "team", "rugby"),
  s("australianFootball", "FOOTBALL_AUSTRALIAN", 29, "team", "rugby"),
  s("baseball", "BASEBALL", 4, "team", "ball"),
  s("softball", "SOFTBALL", 65, "team", "ball"),
  s("cricket", "CRICKET", 14, "team", "ball"),
  s("iceHockey", "ICE_HOCKEY", 38, "team", "ball"),
  s("rollerHockey", "ROLLER_HOCKEY", 52, "team", "ball"),
  s("waterPolo", "WATER_POLO", 80, "team", "swim"),
  s("frisbee", "FRISBEE_DISC", 31, "team", "ball"),
  // Combat
  s("boxing", "BOXING", 11, "combat", "fist"),
  s("martialArts", "MARTIAL_ARTS", 44, "combat", "fist"),
  s("kickboxing", "MARTIAL_ARTS", 44, "combat", "fist", "other", true),
  s("fencing", "FENCING", 27, "combat", "swords"),
  // Water
  s("swim", "SWIMMING_POOL", 74, "water", "swim"),
  s("openSwim", "SWIMMING_OPEN_WATER", 73, "water", "swim"),
  s("rowBoat", "ROWING", 53, "water", "swim"),
  s("paddling", "PADDLING", 46, "water", "swim"),
  s("sailing", "SAILING", 58, "water", "sail"),
  s("surfing", "SURFING", 72, "water", "swim"),
  s("scuba", "SCUBA_DIVING", 59, "water", "swim"),
  // Winter and wheels
  s("skiing", "SKIING", 61, "winter", "ski"),
  s("snowboarding", "SNOWBOARDING", 62, "winter", "ski"),
  s("snowshoeing", "SNOWSHOEING", 63, "winter", "snow"),
  s("iceSkating", "ICE_SKATING", 39, "winter", "snow"),
  s("skating", "SKATING", 60, "winter", "activity"),
  // Outdoors
  s("climb", "ROCK_CLIMBING", 51, "outdoor", "mountain"),
  s("golf", "GOLF", 32, "outdoor", "flag"),
  s("paragliding", "PARAGLIDING", 47, "outdoor", "sail"),
  s("wheelchair", "WHEELCHAIR", 82, "outdoor", "access"),
  s("other", "OTHER_WORKOUT", 0, "other", "timer"),
] as const;

export type SportKey = (typeof SPORTS)[number]["key"];

const BY_KEY = new Map<string, Sport<SportKey>>((SPORTS as readonly Sport<SportKey>[]).map((x) => [x.key, x]));
/** The first sport saved as each Health Connect type: the one that type means (aliases share a code and come later). */
const ALL = SPORTS as readonly Sport<SportKey>[];
const BY_HC = new Map<string, Sport<SportKey>>();
for (const x of ALL) if (!x.alias && !BY_HC.has(x.hc)) BY_HC.set(x.hc, x);

/** The per-exercise types Health Connect has (one lift, one core move): all of them are strength work. */
const MOVE_TYPES: readonly ExerciseTypeName[] = [
  "BACK_EXTENSION", "BARBELL_SHOULDER_PRESS", "BENCH_PRESS", "BENCH_SIT_UP", "BURPEE", "CRUNCH", "DEADLIFT",
  "DUMBBELL_CURL_LEFT_ARM", "DUMBBELL_CURL_RIGHT_ARM", "DUMBBELL_FRONT_RAISE", "DUMBBELL_LATERAL_RAISE",
  "DUMBBELL_TRICEPS_EXTENSION_LEFT_ARM", "DUMBBELL_TRICEPS_EXTENSION_RIGHT_ARM", "DUMBBELL_TRICEPS_EXTENSION_TWO_ARM",
  "FORWARD_TWIST", "JUMPING_JACK", "LAT_PULL_DOWN", "LUNGE", "PLANK", "SQUAT", "UPPER_TWIST",
];

export const isSportKey = (v: unknown): v is SportKey => typeof v === "string" && BY_KEY.has(v);
export const sportByKey = (key: SportKey): Sport<SportKey> => BY_KEY.get(key)!;

/** The sport for a Health Connect exercise type name (`ExerciseTypeName`): unknown or generic types read as "other". */
export function sportOfHc(hc: string): Sport<SportKey> {
  const hit = BY_HC.get(hc);
  if (hit) return hit;
  if ((MOVE_TYPES as readonly string[]).includes(hc)) return BY_KEY.get("strength")!;
  return BY_KEY.get("other")!;
}

/** Sports grouped by family, in the families' order. */
export const sportsByFamily = (): { family: SportFamily; sports: Sport<SportKey>[] }[] =>
  SPORT_FAMILIES.map((family) => ({ family, sports: ALL.filter((x) => x.family === family) })).filter((g) => g.sports.length);
