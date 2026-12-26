// While a workout records, a slim bar over the tab bar: the activity, its time and the bpm, one tap back into it.
// WHOOP locks the app to its live screen; its members ask for exactly this minimised form instead. It is a card
// floating over the page like the tab bar's own chrome, and recording shows as state (the red live dot), not as a
// strain-coloured surface: docs/features/workout-design.md.
import { useSyncExternalStore } from "react";
import { View } from "react-native";
import { ChevronUp, Heart } from "lucide-react-native";
import { i18n } from "@/i18n/config";
import { sportOf } from "@/live/workout";
import { workoutRecorder } from "@/live/workoutRecorder";
import { sportName } from "@/lib/sportName";
import { CARD_CLASS, CardFill, useCardStyle } from "../Card";
import { Icon } from "../Icon";
import { liveBarLabel } from "./liveBarLabel";
import { push } from "../navigate";
import { Press } from "../Press";
import { Text } from "../Text";
import { useTheme } from "../theme";

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
};

export function LiveWorkoutBar() {
  const { c } = useTheme();
  const shadow = useCardStyle();
  const active = useSyncExternalStore(workoutRecorder.subscribe, () => workoutRecorder.getSnapshot().active, () => workoutRecorder.getSnapshot().active);
  if (!active) return null;
  const paused = active.status !== "recording";
  const name = sportName(sportOf(active));
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={liveBarLabel(active.status, name)}
      onPress={() => push("/workout/live")}
      activeScale={0.98}
      className={`${CARD_CLASS} h-12 flex-row items-center gap-3 px-4`}
      style={shadow}
    >
      <CardFill />
      <View className="size-2 rounded-full" style={{ backgroundColor: paused ? c.warning : c["recovery-red-text"] }} />
      <Text className="flex-1 text-meta font-medium tracking-normal text-foreground" numberOfLines={1}>
        {paused ? i18n.t("workouts:live.pausedBar", { name }) : name}
      </Text>
      {!paused && active.lastBpm !== null && (
        <View className="flex-row items-center gap-1">
          <Icon icon={Heart} size={14} tone="recovery-red" strokeWidth={2} />
          <Text className="font-numeric text-body font-bold text-foreground">{active.lastBpm}</Text>
        </View>
      )}
      <Text className="font-numeric text-body font-bold tabular-nums text-foreground">{clock(active.activeMs)}</Text>
      <Icon icon={ChevronUp} size={18} tone="foreground" />
    </Press>
  );
}
