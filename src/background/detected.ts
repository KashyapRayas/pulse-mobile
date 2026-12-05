// "Workout detected": a stretch of raised heart rate that no workout covers, announced once, after it is over. Pure
// (detected.test.ts); alerts.ts reads the store and sends. The sport is named only as far as sportGuess.ts can back it:
// the sport itself when the person's own history agrees, else the family the pattern fits, else what the steps say.
import type { DetectedActivity } from "@/core/algorithms/autoWorkout";
import type { Labelled } from "@/core/algorithms/sportGuess";
import { i18n } from "@/i18n/config";
import { localDay } from "@/lib/time";
import { detectedItem } from "@/queries/activityCost";
import { isOwnData, type Alert, type AlertSource, type Markers } from "./decide";

/** A window must have ended this long ago: the sync lags the band, and a pause in play is not the end of it. */
export const DETECTED_SETTLE_S = 8 * 60;
/** ...and no longer ago than this: a prompt hours late is noise. */
export const DETECTED_STALE_S = 6 * 3600;
/** How many announced windows the marker keeps. */
export const DETECTED_SEEN_KEEP = 30;

export type DetectedInput = {
  now: number;
  timeZone: string;
  source: AlertSource;
  enabled: boolean;
  /** The detected windows of today and yesterday (stage 1 stores them per day). */
  windows: readonly DetectedActivity[];
  /** The labelled history (queries/sportHistory.ts); read only when a window is due. */
  history: readonly Labelled[];
  markers: Markers;
};

/** The windows that are over, recent and not announced yet, oldest first. */
export function dueWindows(windows: readonly DetectedActivity[], now: number, seen: readonly number[]): DetectedActivity[] {
  return windows
    .filter((w) => w.end <= now - DETECTED_SETTLE_S && w.end >= now - DETECTED_STALE_S && !seen.includes(w.start))
    .sort((a, b) => a.start - b.start);
}

/**
 * One alert for the newest due window; every due window is marked, so an older one is not announced a run later. Nothing
 * with the setting off, on demo data, or with nothing due.
 */
export function decideDetected(i: DetectedInput): Alert[] {
  if (!i.enabled || !isOwnData(i.source)) return [];
  const due = dueWindows(i.windows, i.now, i.markers.detectedSeen);
  const newest = due.at(-1);
  if (!newest) return [];
  const item = detectedItem(newest, { history: i.history, timeZone: i.timeZone });
  const minutes = Math.max(1, Math.round((newest.end - newest.start) / 60));
  // The sport (or what the steps say, for a walk or a run), else the family, else only that the heart rate was raised.
  const named = item.guess.sport !== null || item.guess.family === null || item.guess.family === "foot";
  const body =
    item.guess.family === null && item.kind === "cardio"
      ? i18n.t("notifications:workoutDetected.bodyUnknown", { minutes })
      : named
        ? i18n.t("notifications:workoutDetected.bodySport", { minutes, sport: item.label })
        : i18n.t("notifications:workoutDetected.bodyFamily", { minutes, family: item.label });
  return [
    {
      kind: "workout_detected",
      title: i18n.t("notifications:workoutDetected.title"),
      body,
      url: `pulse://${item.logHref.slice(1)}`,
      day: localDay(newest.start, i.timeZone),
      mark: { detectedSeen: [...i.markers.detectedSeen, ...due.map((w) => w.start)].slice(-DETECTED_SEEN_KEEP) },
    },
  ];
}
