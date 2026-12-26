import { i18n } from "@/i18n/config";

/**
 * What a screen reader (and Voice Access) calls the live-workout bar. The bar's text says "{name} paused" whenever the
 * workout is not recording (paused, or interrupted by the phone); its accessible name replaces that text, so it has to
 * say the same: a label that always read "recording" told a TalkBack user that capture was running after it had stopped.
 */
export const liveBarLabel = (status: string, name: string) => i18n.t(status === "recording" ? "workouts:live.open" : "workouts:live.openPaused", { name });
