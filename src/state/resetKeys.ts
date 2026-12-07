// What "Delete everything" removes from AsyncStorage besides the keys reset() already handles (the source, the own
// profile, the Health Connect change token and import state, the telemetry id, the coach's setup and key). The dialog
// promises everything Pulse stored, so every persisted `pulse.*` key is either here or in KEPT, with the reason, and
// resetKeys.test.ts fails on a key that is in neither.

/** Personal data and per-person choices: gone after a reset, as on a fresh install. */
export const RESET_KEYS = [
  "pulse.workout.log",
  "pulse.breathe.log",
  "pulse.recentMetrics",
  "pulse.goals",
  "pulse.weeklyPlan",
  "pulse.nutrition.targets",
  "pulse.dashboard",
  "pulse.homeLayout",
  "pulse.ble.device",
  "pulse.ble.stopped",
  "pulse.ble.autoConnect",
  "pulse.journal.yesterdayOffered",
  "pulse.home.insights.dismissed",
  "pulse.notifications.markers",
  "pulse.workout.haptics",
  "pulse.breathe.haptics",
  "pulse.theme",
  "pulse.language",
  "pulse.coach.activityNotes",
] as const;

/** Persisted keys a reset leaves, and why. */
export const KEPT = {
  "pulse.telemetry": "the person's error-report choice: forgetting it would turn reports back on",
  "pulse.telemetry.sent": "a per-day send counter, not personal data (the id itself is reset)",
  "pulse.shake": "part of the error-report setup",
  "pulse.update": "the cached update check, not personal data",
  "pulse.update.check": "the cached update check, not personal data",
  "pulse.background.settings": "notification and background choices: the OS keeps the scheduled notifications they drive",
  "pulse.background.log": "background run outcomes, no health values",
  "pulse.background.lock": "operational: a run in flight holds it",
  "pulse.notify.recovery": "legacy notification choice, read once by background settings",
  "pulse.notify.syncProblem": "legacy notification choice, read once by background settings",
} as const;
