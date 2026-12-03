import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ store: new Map<string, string>(), forgetAll: vi.fn(async () => {}) }));

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (k: string) => mocks.store.get(k) ?? null,
    setItem: async (k: string, v: string) => void mocks.store.set(k, v),
    removeItem: async (k: string) => void mocks.store.delete(k),
    multiRemove: async (ks: string[]) => ks.forEach((k) => mocks.store.delete(k)),
  },
}));
vi.mock("@/health/ble", () => ({ liveBle: { forgetAll: mocks.forgetAll } }));
vi.mock("@/i18n/config", () => ({ i18n: { t: (k: string) => k } }));

import AsyncStorage from "@react-native-async-storage/async-storage";
import { DASHBOARD_KEY, dashboardChoice, saveDashboard } from "@/actions/dashboard";
import { HOME_LAYOUT_KEY, homeLayout, saveHomeLayout } from "@/actions/homeLayout";
import { pushRecentMetric, RECENT_METRICS_KEY, recentMetrics } from "@/actions/recentMetrics";
import { PLAN_DEFAULTS } from "@/core/algorithms/weeklyPlan";
import { DASHBOARD_DEFAULT } from "@/lib/dashboard";
import { HOME_DEFAULT } from "@/lib/homeLayout";
import { GOALS_KEY, updateGoals } from "./goals";
import { NUTRITION_TARGETS_KEY, saveNutritionTargets } from "./nutrition";
import { forgetPersonalState } from "./resetCaches";
import { RESET_KEYS } from "./resetKeys";
import { PLAN_KEY, updatePlan } from "./weeklyPlan";

beforeEach(() => {
  mocks.store.clear();
  mocks.forgetAll.mockClear();
});

/** What reset() does before it forgets the memory copies: remove the stored keys. */
const removeStoredKeys = () => AsyncStorage.multiRemove([...RESET_KEYS]);

describe("forgetPersonalState", () => {
  it("drops the goals and plan held in memory, so the next edit does not write them back", async () => {
    await updateGoals((g) => ({ ...g, targets: { ...g.targets, steps: 12345 } }));
    await updatePlan((p) => ({ ...p, targets: { ...p.targets, steps: 12000 } }));
    expect(mocks.store.has(GOALS_KEY)).toBe(true);
    expect(mocks.store.has(PLAN_KEY)).toBe(true);

    await removeStoredKeys();
    await forgetPersonalState();

    // An edit that changes nothing re-saves what the module holds: the defaults, so nothing is stored. With the old copy
    // still in memory it would have stored 12345 and 12000 again.
    await updateGoals((g) => g);
    await updatePlan((p) => p);
    expect(mocks.store.has(GOALS_KEY)).toBe(false);
    expect(mocks.store.has(PLAN_KEY)).toBe(false);
    expect(PLAN_DEFAULTS.targets.steps).toBe(8000);
  });

  it("drops the nutrition targets", async () => {
    await saveNutritionTargets({ kcal: 2100, protein: null, carbs: null, fat: null });
    expect(mocks.store.has(NUTRITION_TARGETS_KEY)).toBe(true);
    await removeStoredKeys();
    await forgetPersonalState();
    expect(mocks.store.has(NUTRITION_TARGETS_KEY)).toBe(false);
  });

  it("drops the dashboard choice, the home layout and the recent metrics held in memory", async () => {
    const chosen = DASHBOARD_DEFAULT.slice(0, 3);
    await saveDashboard({ keys: chosen }, DASHBOARD_DEFAULT);
    const hidden = [HOME_DEFAULT.order[0]];
    await saveHomeLayout({ ...HOME_DEFAULT, hidden });
    await pushRecentMetric("recovery");
    expect(await dashboardChoice()).toEqual(chosen);
    expect(await homeLayout()).not.toEqual(HOME_DEFAULT);
    expect(await recentMetrics()).toEqual(["recovery"]);
    expect(mocks.store.has(DASHBOARD_KEY) && mocks.store.has(HOME_LAYOUT_KEY) && mocks.store.has(RECENT_METRICS_KEY)).toBe(true);

    await removeStoredKeys();
    await forgetPersonalState();

    expect(await dashboardChoice()).toBeNull();
    expect(await homeLayout()).toEqual(HOME_DEFAULT);
    expect(await recentMetrics()).toEqual([]);
    // The next push starts from an empty list instead of writing "recovery" back.
    await pushRecentMetric("sleep");
    expect(JSON.parse(mocks.store.get(RECENT_METRICS_KEY) ?? "[]")).toEqual(["sleep"]);
  });

  it("forgets the band once, and finishes when the band cannot be forgotten", async () => {
    await forgetPersonalState();
    expect(mocks.forgetAll).toHaveBeenCalledTimes(1);
    mocks.forgetAll.mockRejectedValueOnce(new Error("ble_unavailable"));
    await expect(forgetPersonalState()).resolves.toBeUndefined();
  });
});
