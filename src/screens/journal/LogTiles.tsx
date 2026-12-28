// Journal's Log tiles (spec §11 LG1), pulse's (app)/journal/Log.tsx without its sheet (that is app/log.tsx):
// one tile per thing to log, with the day's figure, each opening its sheet. A row that scrolls edge to edge, as the
// day strip above it.
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";
import { CalendarHeart, Droplet, FlaskConical, HeartPulse, Plus, Scale, Smile, Thermometer, Utensils, type LucideIcon } from "lucide-react-native";
import type { LogKind } from "@/queries/log";
import type { DayLogVM as LogVM } from "@/queries/journalExtras";
import { CARD_CLASS, CardFill, useCardStyle } from "@/ui/Card";
import { Icon } from "@/ui/Icon";
import { Text } from "@/ui/Text";
import { Press } from "@/ui/Press";
import { push } from "@/ui/navigate";
import { logHref, tileText } from "./tiles";

export const ICON: Record<LogKind, LucideIcon> = {
  water: Droplet,
  food: Utensils,
  weight: Scale,
  spo2: HeartPulse,
  mood: Smile,
  symptoms: Thermometer,
  period: CalendarHeart,
  ovulation: FlaskConical,
};

function Tile({ k, vm }: { k: LogKind; vm: LogVM }) {
  const shadow = useCardStyle();
  const { label, figure: t, aria } = tileText(k, vm, true);
  return (
    <Press
      activeScale={0.96}
      accessibilityRole="button"
      accessibilityLabel={aria}
      onPress={() => push(logHref(k, vm))}
      className={`${CARD_CLASS} h-24 w-28 justify-between p-3`}
      style={shadow}
    >
      <CardFill />
      <View className="w-full flex-row items-start justify-between">
        <Icon icon={ICON[k]} size={20} tone="foreground-secondary" strokeWidth={1.75} />
        <Icon icon={Plus} size={16} tone="foreground-secondary" strokeWidth={2} />
      </View>
      <View className="min-w-0">
        {t && (
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} className="font-numeric text-body font-bold tabular-nums">
            {t.value}
          </Text>
        )}
        <Text className="text-meta font-semibold">{label}</Text>
      </View>
    </Press>
  );
}

export function LogTiles({ vm }: { vm: LogVM }) {
  const { t } = useTranslation("journal");
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={120} decelerationRate="fast" accessibilityLabel={t("tiles.scroll")} className="-mx-4" contentContainerClassName="gap-2 px-4 pb-1">
      {vm.kinds.map((k) => (
        <Tile key={k} k={k} vm={vm} />
      ))}
    </ScrollView>
  );
}
