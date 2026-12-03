// "Delete everything" removes the stored keys (resetKeys.ts), but several modules read theirs once and keep the value in
// memory: until the app restarted they would still show the old goals, plan, layout and band, and the next edit would
// write the old values back. This forgets each one in memory, and for the band disconnects it. reset() calls it after
// the keys are gone; app.ts loads it on demand.
import { forgetDashboard } from "@/actions/dashboard";
import { forgetHomeLayout } from "@/actions/homeLayout";
import { forgetRecentMetrics } from "@/actions/recentMetrics";
import { liveBle } from "@/health/ble";
import { resetGoals } from "./goals";
import { saveNutritionTargets } from "./nutrition";
import { resetPlan } from "./weeklyPlan";
import { NO_CUSTOM } from "@/nutrition/targets";

export async function forgetPersonalState(): Promise<void> {
  forgetDashboard();
  forgetHomeLayout();
  forgetRecentMetrics();
  // These write the defaults, which are stored as nothing, and tell every screen showing them.
  await Promise.all([resetGoals(), resetPlan(), saveNutritionTargets(NO_CUSTOM)]);
  // A live link may re-create the remembered band; the band forgets it, then the next connect starts clean.
  await liveBle.forgetAll().catch(() => {});
}
