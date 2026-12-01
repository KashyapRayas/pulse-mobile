import { beforeAll, describe, expect, it } from "vitest";
import { MemoryStore } from "@/data/memory";
import { SCENARIO, seedDemo } from "@/data/seed";
import type { Profile } from "@/data/types";
import { addDays, localMidnight } from "@/lib/time";
import { runPipeline } from "@/pipeline";
import type { QueryCtx } from "./ctx";
import { getIllnessInsights, illnessStatus } from "./illnessExtras";

const TZ = "Asia/Kolkata";
const TODAY = "2026-10-02";
const NOW = Date.parse("2026-10-02T14:00:00+05:30") / 1000;
const PROFILE: Profile = { birthDate: "1990-01-01", sex: "male", maxHr: 183, heightCm: 178, timeZone: TZ };
let ctx: QueryCtx;

beforeAll(async () => {
  const store = new MemoryStore();
  await seedDemo(store, { today: TODAY, timeZone: TZ, now: NOW });
  await runPipeline(store, PROFILE, { today: TODAY });
  ctx = { store, profile: PROFILE, timeZone: TZ, today: TODAY, now: NOW, sync: { lastSyncTs: NOW, firstDay: addDays(TODAY, -179), lastError: null } };
}, 120_000);

describe("illnessStatus", () => {
  it("separates a single change, mild, raised, strong, logged and suppressed states", () => {
    expect(illnessStatus({ level: "quiet", score: 30, signalCount: 1 })).toBe("watch");
    expect(illnessStatus({ level: "quiet", score: 10, signalCount: 0 })).toBe("quiet");
    expect(illnessStatus({ level: "mild", score: 30, signalCount: 2 })).toBe("mild");
    expect(illnessStatus({ level: "raised", score: 60, signalCount: 2 })).toBe("raised");
    expect(illnessStatus({ level: "raised", score: 80, signalCount: 3 })).toBe("strong");
    expect(illnessStatus({ level: "alreadyUnwell", score: 20, signalCount: 0 })).toBe("unwell");
    expect(illnessStatus({ level: "suppressed", score: 20, signalCount: 2 })).toBe("suppressed");
  });
});

describe("getIllnessInsights", () => {
  it("shows the seeded illness peak with personal contributors, causal history and an episode", async () => {
    const peak = addDays(TODAY, SCENARIO.illness.start + 2 - 179);
    const vm = await getIllnessInsights(peak, ctx);
    expect(vm.status.value?.level).toBe("unwell");
    expect(vm.status.value?.signalCount).toBeGreaterThanOrEqual(2);
    expect(vm.contributors.filter((c) => c.contributing).length).toBe(vm.status.value?.signalCount);
    expect(vm.contributors.find((c) => c.key === "restingHr")?.delta).toBeGreaterThan(0);
    expect(vm.contributors.find((c) => c.key === "hrv")?.delta).toBeLessThan(0);
    expect(vm.insights.join(" ")).toContain("logged feeling unwell");
    expect(vm.trend).toHaveLength(30);
    expect(vm.trend.at(-1)?.day).toBe(peak);
    expect(vm.episodes.some((e) => e.start <= peak && e.end >= peak)).toBe(true);
    expect(vm.recovery.value?.value).not.toBeNull();
  });

  it("reports the exact remaining calibration nights without a fabricated signal", async () => {
    const thirteenth = addDays(TODAY, 13 - 179);
    const vm = await getIllnessInsights(thirteenth, ctx);
    expect(vm.setup).toEqual({ baselineNights: 13, requiredNights: 14 });
    expect(vm.status).toMatchObject({ value: null, reason: "calibrating", nightsLeft: 1 });
    expect(vm.insights).toEqual([]);
    expect(vm.trend.every((p) => p.score === null)).toBe(true);
  });

  it("puts symptom logs and feeling-unwell check-ins beside the measurements", async () => {
    const peak = addDays(TODAY, SCENARIO.illness.start + 2 - 179);
    const ts = localMidnight(peak, TZ) + 12 * 3600;
    await ctx.store.addLoggedEntries([{ id: "illness-test-symptom", type: "symptoms", ts, day: peak, data: { symptoms: ["HEADACHE"] }, createdAt: ts, source: "pulse" }]);
    await ctx.store.setJournal({ day: addDays(peak, -1), tag: "illness", value: 1 });
    const vm = await getIllnessInsights(peak, ctx);
    expect(vm.context.some((c) => c.kind === "symptoms" && c.detail === "Headache")).toBe(true);
    expect(vm.context.some((c) => c.kind === "unwell" && c.detail === "Feeling unwell")).toBe(true);
    expect(vm.episodes.find((e) => e.start <= peak && e.end >= peak)?.contextDays).toBeGreaterThan(0);
  });

  it("keeps a day with no stored night missing", async () => {
    const store = new MemoryStore();
    const empty: QueryCtx = { ...ctx, store };
    const vm = await getIllnessInsights(TODAY, empty);
    expect(vm.status).toMatchObject({ value: null, reason: "awaiting_sleep_sync" });
    expect(vm.contributors).toHaveLength(4);
    expect(vm.contributors.every((c) => c.metric.value === null && c.baseline === null && !c.contributing)).toBe(true);
    expect(vm.episodes).toEqual([]);
    expect(vm.recovery.value).toBeNull();
  });
});
