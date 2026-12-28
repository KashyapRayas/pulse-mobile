// At app start (src/state/app.tsx's boot) and after a settings change: the task registration and the check-in
// schedule made to match the settings. Idempotent, never throws.
import { parseTime } from "./decide";
import { readJournal } from "@/lib/journalSwitch";
import { cancelCheckIn, installNotificationHandler, notificationPermission, scheduleCheckIn } from "./notify";
import { readSettings, type BackgroundSettings } from "./settings";
import { syncRegistration } from "./task";

export async function startBackground(): Promise<void> {
  try {
    installNotificationHandler();
    const s = await readSettings();
    await syncRegistration(s.backgroundSync);
    await applyCheckIn(s);
  } catch (e) {
    console.warn("[background] start", e instanceof Error ? e.message : String(e));
  }
}

/** The calls to applyCheckIn, chained. applyCheckInNow is written never to reject; the chain does not depend on it. */
let checkInQueue: Promise<void> = Promise.resolve();

/**
 * The daily reminder on the system's schedule, or off, as the settings say. With the journal hidden (Settings › App ›
 * Journal) it is off whatever the setting is: the setting is kept, and the reminder returns with the journal.
 */
export function applyCheckIn(s: Pick<BackgroundSettings, "checkIn" | "checkInTime">): Promise<void> {
  // One at a time, in the order asked: scheduling awaits the system a few times, and a second call (the journal switched
  // off a moment after on) must not cancel in the middle of the first's schedule and then be overtaken by it.
  const run = checkInQueue.then(() => applyCheckInNow(s));
  // The chain goes on whatever this call does: a rejection must not make every later call skip its turn.
  checkInQueue = run.catch(() => {});
  return run;
}

async function applyCheckInNow(s: Pick<BackgroundSettings, "checkIn" | "checkInTime">): Promise<void> {
  try {
    const t = parseTime(s.checkInTime);
    if (s.checkIn && t && (await readJournal()) && (await notificationPermission()) === "granted") await scheduleCheckIn(t.hour, t.minute);
    else await cancelCheckIn();
  } catch (e) {
    console.warn("[background] check-in", e instanceof Error ? e.message : String(e));
  }
}
