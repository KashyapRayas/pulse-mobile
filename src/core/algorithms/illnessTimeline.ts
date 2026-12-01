// Pulse-only presentation of the stored illness signal: an escalation gate and causal 90-night episode grouping.
// A strong signal means more corroborating body-strain evidence, never a diagnosis or a disease-severity estimate.
import type { IllnessLevel, IllnessResult } from "../scoring/illness";

export const STRONG_ILLNESS_SCORE = 75;
export const STRONG_ILLNESS_SIGNALS = 3;

/** A raised, well-corroborated signal. Logged illness alone cannot escalate it. */
export function isStrongIllnessSignal(result: Pick<IllnessResult, "score" | "level" | "signalCount">): boolean {
  return result.level === "raised" && result.score >= STRONG_ILLNESS_SCORE && result.signalCount >= STRONG_ILLNESS_SIGNALS;
}

export type IllnessTimelineDay = {
  day: string;
  result: (Pick<IllnessResult, "score" | "level" | "signalCount" | "firedSignals"> & { baselineTrusted: boolean }) | null;
};

export type IllnessEpisode = {
  start: string;
  end: string;
  days: IllnessTimelineDay[];
  peakScore: number;
  strong: boolean;
};

const nextDay = (day: string) => {
  const at = new Date(`${day}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() + 1);
  return at.toISOString().slice(0, 10);
};

/** A mild, raised, or feeling-unwell result belongs in the history; quiet and confounder-suppressed nights do not. */
const episodeLevel = (level: IllnessLevel) => level === "mild" || level === "raised" || level === "alreadyUnwell";

function finish(days: IllnessTimelineDay[]): IllnessEpisode | null {
  if (!days.length) return null;
  return {
    start: days[0].day,
    end: days.at(-1)!.day,
    days: [...days],
    peakScore: Math.max(...days.map((d) => d.result?.score ?? 0)),
    strong: days.some((d) => d.result != null && isStrongIllnessSignal(d.result)),
  };
}

/**
 * Groups adjacent signal nights, oldest input first, newest episode first in the result. A quiet, suppressed,
 * untrusted, missing, or unscored night ends the episode: Pulse never joins separate bouts across a data gap.
 */
export function illnessEpisodes(input: readonly IllnessTimelineDay[]): IllnessEpisode[] {
  const days = [...input].sort((a, b) => a.day.localeCompare(b.day));
  const out: IllnessEpisode[] = [];
  let current: IllnessTimelineDay[] = [];
  let expected: string | null = null;
  for (const day of days) {
    const active = day.result?.baselineTrusted === true && episodeLevel(day.result.level);
    if (active && day.day === expected) {
      current.push(day);
    } else {
      const episode = finish(current);
      if (episode) out.push(episode);
      current = active ? [day] : [];
    }
    expected = active ? nextDay(day.day) : null;
  }
  const episode = finish(current);
  if (episode) out.push(episode);
  return out.reverse();
}
