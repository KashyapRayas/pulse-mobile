// What a log tile says, and where it goes (Journal's Log tiles, src/screens/journal/LogTiles.tsx, and the Log page,
// src/screens/log/LogMenu.tsx): a kind's label, the day's figure, the sentence a screen reader hears, and the route of
// its sheet. Pure, so the two screens say the same thing and a test can hold them to it.
import { i18n } from "@/i18n/config";
import { DAY, FORMATS, formatDay, quantityText } from "@/lib/format";
import type { DayLogVM as LogVM } from "@/queries/journalExtras";
import { KIND_LABEL, MOODS, VALENCES, type LogData, type LogKind } from "@/queries/log";

const moodLabel = (v: string) => [...MOODS, ...VALENCES].find(([k]) => k === v)?.[1];

/** Each tile's figure for the day shown: a total, the latest reading, or nothing yet. */
export function tileValue(k: LogKind, vm: LogVM): { value: string; sub?: string } | null {
  switch (k) {
    case "water":
      return vm.water.total ? { value: quantityText(vm.water.total, "ml", "grouped") } : { value: i18n.t("journal:tiles.none") };
    case "food":
      return vm.food.kcal ? { value: `${FORMATS.grouped(vm.food.kcal)} kcal` } : { value: i18n.t("journal:tiles.none") };
    case "weight": {
      const w = vm.body.latest;
      return w ? { value: quantityText(w.kg, "kg", "decimal1"), sub: w.day === vm.day ? undefined : formatDay(w.day, DAY.monthDay) } : null;
    }
    case "spo2":
      return vm.spo2 !== null ? { value: `${vm.spo2}%` } : null;
    case "mood": {
      const m = vm.moods.at(-1)?.data as LogData["moods"] | undefined;
      return m ? { value: moodLabel(m.moods[0] ?? m.valence ?? "") ?? i18n.t("journal:tiles.logged") } : null;
    }
    case "symptoms":
      return { value: vm.symptoms.length ? i18n.t("journal:tiles.symptomsLogged", { count: vm.symptoms.length }) : i18n.t("journal:tiles.none") };
    default:
      return null;
  }
}

/** The route of a log sheet, over Journal's day (`d` left out for today). Food opens Nutrition's food sheet, as halo's does. */
export const logHref = (kind: LogKind, vm: Pick<LogVM, "day" | "today">) => {
  const d = vm.day === vm.today ? "" : `d=${vm.day}`;
  return kind === "food" ? `/food${d && `?${d}`}` : `/log?kind=${kind}${d && `&${d}`}`;
};

/**
 * A kind's words for the day shown: its label, the day's figure (null when nothing is logged), and what a screen reader
 * says. `short`: the names that fit the 112 px tile on one line; the Log page's rows have room for the full ones.
 */
export function tileText(k: LogKind, vm: LogVM, short: boolean) {
  const tr = (key: string, o?: Record<string, unknown>) => i18n.t(`journal:${key}` as never, o as never) as unknown as string;
  const figure = tileValue(k, vm);
  const label = short && (k === "ovulation" || k === "spo2") ? tr(`kindShort.${k}`) : KIND_LABEL[k];
  const name = label.toLocaleLowerCase(i18n.language);
  const aria = figure ? (figure.sub ? tr("tiles.ariaDated", { label, value: figure.value, date: figure.sub, name }) : tr("tiles.aria", { label, value: figure.value, name })) : tr("tiles.log", { name });
  return { label, figure, aria };
}
