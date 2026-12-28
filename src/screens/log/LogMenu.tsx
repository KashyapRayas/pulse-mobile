// The Log page `/log-menu?d=`: what the Journal tab's log tiles are, as rows. With the journal switched off (Settings › App
// › Journal) the tab is gone, and it was the only way to reach the log sheets for water, weight, mood, SpO₂, period and
// ovulation, so the + menu's Log row opens this instead. Each row opens the same sheet its tile does.
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { getDayLog, type DayLogVM } from "@/queries/journalExtras";
import { todayOf } from "@/queries/common";
import { isCycleKind, LOG_KINDS, type LogKind } from "@/queries/log";
import { useApp } from "@/state/app";
import { parseDay } from "@/lib/url";
import { ICON, logHref, tileText } from "@/screens/journal/LogTiles";
import { LoadError } from "@/screens/journal/LoadError";
import { useScreen } from "@/screens/useScreen";
import { Icon } from "@/ui/Icon";
import { push } from "@/ui/navigate";
import { Press } from "@/ui/Press";
import { Skeleton } from "@/ui/Skeleton";
import { TaskPage } from "@/ui/shells/TaskPage";
import { Text } from "@/ui/Text";
import { TYPE } from "@/ui/type";

const ROW = "min-h-12 flex-row items-center gap-3 rounded-xl px-3";

/** One kind: its icon and name, with the day's figure beside it, muted. The whole row is the button. */
function Row({ k, vm }: { k: LogKind; vm: DayLogVM }) {
  const { label, figure, aria } = tileText(k, vm, false);
  return (
    <Press activeBg="bg-fill-pressed" accessibilityRole="button" accessibilityLabel={aria} onPress={() => push(logHref(k, vm))} className={ROW}>
      <Icon icon={ICON[k]} size={20} tone="foreground-secondary" strokeWidth={1.75} />
      <Text className={`${TYPE.rowTitle} min-w-0 flex-1`}>{label}</Text>
      {!!figure && (
        <Text numberOfLines={1} className="max-w-[45%] text-meta text-muted-foreground tabular-nums">
          {figure.value}
        </Text>
      )}
    </Press>
  );
}

export function LogMenuPage() {
  const { t } = useTranslation("journal");
  const { d } = useLocalSearchParams<{ d?: string }>();
  // The skeleton has the rows the list will: the cycle kinds are only for a female profile (getDayLog).
  const female = useApp((s) => s.profile?.sex === "female");
  const rows = LOG_KINDS.filter((k) => female || !isCycleKind(k)).length;
  const { data: vm, error, reload } = useScreen((ctx) => getDayLog(parseDay(d, todayOf(ctx)).d, ctx), ["log-menu", d]);
  return (
    <TaskPage title={t("page.log")}>
      {vm ? (
        <View className="gap-1">
          {vm.kinds.map((k) => (
            <Row key={k} k={k} vm={vm} />
          ))}
        </View>
      ) : error ? (
        <LoadError retry={reload} />
      ) : (
        // The list's own shape while it reads: one row per kind this profile has, with the same gap, so nothing moves.
        <View accessibilityElementsHidden className="gap-1">
          {Array.from({ length: rows }, (_, i) => (
            <Skeleton key={i} className="h-12 rounded-xl" />
          ))}
        </View>
      )}
    </TaskPage>
  );
}
