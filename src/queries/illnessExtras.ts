// Pulse-only Illness insights: the stored causal Health Monitor results with symptoms and Recovery context.
// No rescore and no new stored value: the 30-night chart and 90-night episodes are views over existing rows.
import type { VitalStatus } from "@/core/algorithms/healthMonitor";
import { illnessEpisodes, isStrongIllnessSignal, type IllnessEpisode } from "@/core/algorithms/illnessTimeline";
import { illnessBaselineWindow, illnessMinBaselineNights, mildThreshold, type IllnessResult } from "@/core/scoring/illness";
import type { ScoreRow } from "@/data/store";
import { i18n } from "@/i18n/config";
import { dayLabel } from "@/lib/format";
import type { Metric } from "@/lib/reasons";
import { addDays, localMidnight } from "@/lib/time";
import { dayHref, metricHref } from "@/lib/url";
import { quantity, shownValue } from "@/lib/units";
import type { HealthMonitorRow } from "@/pipeline/types";
import { nightReason, none, ok, todayOf, type QueryCtx } from "./common";
import { VITAL_LABEL } from "./home";
import { describeEntry } from "./log";

export type IllnessStatus = "quiet" | "watch" | "mild" | "raised" | "strong" | "unwell" | "suppressed";
export type IllnessVitalKey = "restingHr" | "hrv" | "resp" | "skinTempDev";

export type IllnessContributor = {
  key: IllnessVitalKey;
  label: string;
  unit: string;
  metric: Metric<number>;
  format: "int" | "decimal1" | "signed1";
  baseline: number | null;
  delta: number | null;
  deltaPct: number | null;
  contributing: boolean;
  status: VitalStatus;
  href: string;
};

export type IllnessEpisodeVM = {
  start: string;
  end: string;
  days: number;
  peakScore: number;
  strong: boolean;
  contributors: string[];
  contextDays: number;
};

export type IllnessContextEntry = { day: string; label: string; detail: string; kind: "symptoms" | "unwell" };

export type IllnessInsightsVM = {
  day: string;
  isToday: boolean;
  status: Metric<{ level: IllnessStatus; score: number; signalCount: number }>;
  insights: string[];
  contributors: IllnessContributor[];
  trend: { day: string; score: number | null; level: IllnessStatus | null }[];
  episodes: IllnessEpisodeVM[];
  recovery: Metric<{ value: number; previousAverage: number | null; delta: number | null }>;
  context: IllnessContextEntry[];
  setup: { baselineNights: number; requiredNights: number };
};

type StoredMonitor = Extract<HealthMonitorRow, { reason: null }>;

const VITALS: {
  key: IllnessVitalKey;
  storedUnit: "bpm" | "ms" | "rpm" | "°C";
  deviation?: boolean;
  format: IllnessContributor["format"];
  detail: string;
  fired: string;
}[] = [
  { key: "restingHr", storedUnit: "bpm", format: "int", detail: "rhr", fired: "RHR up" },
  { key: "hrv", storedUnit: "ms", format: "int", detail: "hrv", fired: "HRV down" },
  { key: "resp", storedUnit: "rpm", format: "decimal1", detail: "resp", fired: "respiration up" },
  { key: "skinTempDev", storedUnit: "°C", deviation: true, format: "signed1", detail: "skin", fired: "skin temp up" },
];

const vitalLabel = (key: IllnessVitalKey) => (key === "skinTempDev" ? i18n.t("health:vital.skinTemp") : VITAL_LABEL[key]);

/** Presentation only: the underlying stored IllnessLevel stays unchanged. */
export function illnessStatus(result: Pick<IllnessResult, "level" | "score" | "signalCount">): IllnessStatus {
  if (isStrongIllnessSignal(result)) return "strong";
  switch (result.level) {
    case "raised":
      return "raised";
    case "mild":
      return "mild";
    case "alreadyUnwell":
      return "unwell";
    case "suppressed":
      return "suppressed";
    default:
      return result.signalCount === 1 && result.score >= mildThreshold ? "watch" : "quiet";
  }
}

function baselineNights(rows: readonly ScoreRow[], day: string): number {
  const from = addDays(day, -illnessBaselineWindow);
  const prior = rows.filter((r) => r.day < day && r.day >= from && r.health_monitor?.reason === null);
  const count = (key: "restingHr" | "hrv") =>
    prior.filter((r) => {
      const hm = r.health_monitor as StoredMonitor;
      return hm.vitals.find((v) => v.key === key)?.value != null;
    }).length;
  return Math.min(illnessMinBaselineNights, Math.max(count("restingHr"), count("hrv")));
}

function contributors(hm: StoredMonitor | undefined, day: string, today: string): IllnessContributor[] {
  return VITALS.map((spec) => {
    const reading = hm?.vitals.find((v) => v.key === spec.key);
    const q = quantity(spec.storedUnit);
    const convert = (value: number) => shownValue(spec.storedUnit, value, spec.deviation);
    const value = reading?.value != null ? convert(reading.value) : null;
    const baseline = reading?.range ? (convert(reading.range.low) + convert(reading.range.high)) / 2 : null;
    const delta = value != null && baseline != null ? value - baseline : null;
    return {
      key: spec.key,
      label: vitalLabel(spec.key),
      unit: q.unit,
      metric: value != null ? ok(value) : none("no_data"),
      format: spec.format,
      baseline,
      delta,
      deltaPct: delta != null && baseline != null && Math.abs(baseline) > 0.01 ? (100 * delta) / Math.abs(baseline) : null,
      contributing: hm?.illness.firedSignals.includes(spec.fired) ?? false,
      status: reading?.status ?? "no_data",
      href: dayHref(metricHref(spec.detail), day, today),
    };
  });
}

function recovery(rows: readonly ScoreRow[], day: string, isToday: boolean): IllnessInsightsVM["recovery"] {
  const current = rows.find((r) => r.day === day)?.recovery;
  if (!current || current.value == null) return none(current?.reason ?? (isToday ? "awaiting_sleep_sync" : "no_data"), current?.nightsLeft);
  const prior = rows.filter((r) => r.day < day && r.day >= addDays(day, -7) && r.recovery?.value != null).map((r) => r.recovery!.value!);
  const previousAverage = prior.length ? prior.reduce((a, b) => a + b, 0) / prior.length : null;
  return ok({ value: current.value, previousAverage, delta: previousAverage == null ? null : current.value - previousAverage }, current.provisional);
}

function contextEntries(rows: Awaited<ReturnType<QueryCtx["store"]["loggedEntries"]>>, journal: Awaited<ReturnType<QueryCtx["store"]["allJournal"]>>, day: string, today: string): IllnessContextEntry[] {
  const from = addDays(day, -6);
  const symptoms = rows
    .filter((r) => r.type === "symptoms" && r.day >= from && r.day <= day)
    .map((r): IllnessContextEntry => ({ day: r.day, label: dayLabel(r.day, today), detail: describeEntry("symptoms", r.data).detail, kind: "symptoms" }));
  const unwell = journal
    .filter((r) => r.tag === "illness" && r.value > 0 && r.day >= from && r.day <= day)
    .map((r): IllnessContextEntry => ({ day: r.day, label: dayLabel(r.day, today), detail: i18n.t("illness:unwell"), kind: "unwell" }));
  return [...symptoms, ...unwell].sort((a, b) => b.day.localeCompare(a.day) || a.kind.localeCompare(b.kind));
}

const FACTOR_KEYS = {
  alcohol: "alcohol",
  stress: "stress",
  sauna: "sauna",
  "a hard or late workout": "workout",
  travel: "travel",
} as const;
type FactorKey = (typeof FACTOR_KEYS)[keyof typeof FACTOR_KEYS] | "other";
const factorKey = (reason: string): FactorKey => (reason in FACTOR_KEYS ? FACTOR_KEYS[reason as keyof typeof FACTOR_KEYS] : "other");

function insights(hm: StoredMonitor, cs: IllnessContributor[], currentEpisode: IllnessEpisode | undefined): string[] {
  const result = hm.illness;
  const status = illnessStatus(result);
  const changed = cs.filter((c) => c.contributing);
  const names = changed.map((c) => c.label);
  const out: string[] = [];
  if (status === "suppressed") {
    const factors = result.suppressedBy.map((r) => i18n.t(`illness:factor.${factorKey(r)}`));
    out.push(i18n.t("illness:insight.suppressed", { factors: factors.join(", ") }));
  } else if (status === "unwell") {
    out.push(i18n.t("illness:insight.unwell"));
  } else if (names.length >= 2) {
    out.push(i18n.t(status === "strong" ? "illness:insight.strong" : "illness:insight.combined", { first: names[0], second: names[1], count: result.signalCount }));
  } else if (names.length === 1) {
    out.push(i18n.t("illness:insight.single", { name: names[0] }));
  } else if (status === "quiet") {
    out.push(i18n.t("illness:insight.quiet"));
  }
  if (currentEpisode && currentEpisode.days.length >= 2) out.push(i18n.t("illness:insight.persist", { count: currentEpisode.days.length }));
  return out;
}

function episodeVM(episode: IllnessEpisode, context: IllnessContextEntry[]): IllnessEpisodeVM {
  const counts = new Map<string, number>();
  for (const day of episode.days) for (const fired of day.result?.firedSignals ?? []) counts.set(fired, (counts.get(fired) ?? 0) + 1);
  const contributors = VITALS.filter((v) => counts.has(v.fired))
    .sort((a, b) => (counts.get(b.fired)! - counts.get(a.fired)!) || VITALS.indexOf(a) - VITALS.indexOf(b))
    .slice(0, 3)
    .map((v) => vitalLabel(v.key));
  return {
    start: episode.start,
    end: episode.end,
    days: episode.days.length,
    peakScore: episode.peakScore,
    strong: episode.strong,
    contributors,
    contextDays: new Set(context.filter((c) => c.day >= episode.start && c.day <= episode.end).map((c) => c.day)).size,
  };
}

/** Illness insights `/health/illness` for `day`. Only data stored on or before that day is read. */
export async function getIllnessInsights(day: string, ctx: QueryCtx): Promise<IllnessInsightsVM> {
  const today = todayOf(ctx);
  const isToday = day === today;
  const from = addDays(day, -89);
  const [rows, logged, journal] = await Promise.all([
    ctx.store.scoresIn({ from, to: day }),
    ctx.store.loggedEntries(localMidnight(addDays(day, -89), ctx.timeZone), 10_000),
    ctx.store.allJournal(),
  ]);
  const row = rows.find((r) => r.day === day);
  const hm = row?.health_monitor;
  const nights = baselineNights(rows, day);
  let status: IllnessInsightsVM["status"];
  if (!hm) status = none(isToday ? "awaiting_sleep_sync" : "band_not_worn");
  else if (hm.reason !== null) status = none(nightReason(hm.reason, isToday));
  else if (!hm.illness.baselineTrusted) status = none("calibrating", Math.max(0, illnessMinBaselineNights - nights));
  else status = ok({ level: illnessStatus(hm.illness), score: hm.illness.score, signalCount: hm.illness.signalCount });

  const timeline = rows.map((r) => ({ day: r.day, result: r.health_monitor?.reason === null ? r.health_monitor.illness : null }));
  const episodes = illnessEpisodes(timeline);
  const currentEpisode = episodes.find((e) => e.start <= day && e.end >= day);
  const cs = contributors(hm?.reason === null ? hm : undefined, day, today);
  const recentContext = contextEntries(logged, journal, day, today);
  // Episode context uses the whole 90-night read, while the screen's detailed list is the selected week's entries.
  const episodeContext = logged
    .filter((r) => r.type === "symptoms")
    .map((r): IllnessContextEntry => ({ day: r.day, label: r.day, detail: "", kind: "symptoms" }))
    .concat(journal.filter((r) => r.tag === "illness" && r.value > 0).map((r): IllnessContextEntry => ({ day: r.day, label: r.day, detail: "", kind: "unwell" })));

  return {
    day,
    isToday,
    status,
    insights: hm?.reason === null && hm.illness.baselineTrusted ? insights(hm, cs, currentEpisode) : [],
    contributors: cs,
    trend: Array.from({ length: 30 }, (_, k) => {
      const d = addDays(day, k - 29);
      const result = rows.find((r) => r.day === d)?.health_monitor;
      const trusted = result?.reason === null && result.illness.baselineTrusted;
      return { day: d, score: trusted ? result.illness.score : null, level: trusted ? illnessStatus(result.illness) : null };
    }),
    episodes: episodes.slice(0, 6).map((e) => episodeVM(e, episodeContext)),
    recovery: recovery(rows, day, isToday),
    context: recentContext,
    setup: { baselineNights: nights, requiredNights: illnessMinBaselineNights },
  };
}
