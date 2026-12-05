// A sport's name and a family's, in the language in use (the catalogue is src/core/algorithms/sports.ts: keys, no words).
import { i18n } from "@/i18n/config";
import type { SportFamily, SportKey } from "@/core/algorithms/sports";

export const sportName = (key: SportKey): string => i18n.t(`workouts:sports.${key}`);
export const familyName = (family: SportFamily): string => i18n.t(`workouts:families.${family}`);
