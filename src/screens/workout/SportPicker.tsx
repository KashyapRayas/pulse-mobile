// The sport picker, shared by Start and the log form: a search field, the sports used most recently, then every sport
// grouped by family (rules in picker.ts). Searching shows one flat list of what matches, grouped the same way.
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Check, Search, X } from "lucide-react-native";
import { sportByKey, type SportKey } from "@/core/algorithms/sports";
import { familyName, sportName } from "@/lib/sportName";
import { SPORT_ICON } from "@/ui/icons";
import { cn } from "@/ui/cn";
import { Divided } from "@/ui/Divided";
import { Icon } from "@/ui/Icon";
import { Press } from "@/ui/Press";
import { Text } from "@/ui/Text";
import { TYPE } from "@/ui/type";
import { EmptyState } from "@/ui/shells/EmptyState";
import { TaskSection } from "@/ui/shells/TaskPage";
import { TextField } from "@/screens/settings/controls";
import { groupedSports } from "./picker";

export function SportPicker({ value, recent, suggested = [], onPick }: { value: SportKey | ""; recent: readonly SportKey[]; suggested?: readonly SportKey[]; onPick: (k: SportKey) => void }) {
  const { t } = useTranslation("workouts");
  const [q, setQ] = useState("");
  const groups = useMemo(() => groupedSports(sportName, q), [q]);
  return (
    <View className="pt-2">
      <TextField
        variant="search"
        accessibilityLabel={t("start.search")}
        placeholder={t("start.search")}
        value={q}
        onChangeText={setQ}
        returnKeyType="search"
        autoCapitalize="none"
        left={
          <View className="w-11 justify-center pl-4" pointerEvents="none">
            <Icon icon={Search} size={20} tone="muted-foreground" />
          </View>
        }
        right={
          q ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t("start.clearSearch")} hitSlop={8} onPress={() => setQ("")} className="size-11 items-center justify-center">
              <Icon icon={X} size={18} tone="muted-foreground" />
            </Pressable>
          ) : undefined
        }
      />
      {!q && suggested.length > 0 && (
        <>
          <View className="mt-4"><TaskSection>{t("log.likely")}</TaskSection></View>
          <Divided>{suggested.map((k) => <SportRow key={`s-${k}`} k={k} on={k === value} onPick={onPick} />)}</Divided>
        </>
      )}
      {!q && recent.length > 0 && (
        <>
          <View className="mt-4"><TaskSection>{t("start.recent")}</TaskSection></View>
          <Divided>{recent.map((k) => <SportRow key={`r-${k}`} k={k} on={k === value} onPick={onPick} />)}</Divided>
        </>
      )}
      {groups.map((g) => (
        <View key={g.family}>
          <View className="mt-4"><TaskSection>{familyName(g.family)}</TaskSection></View>
          <Divided>{g.sports.map((k) => <SportRow key={k} k={k} on={k === value} onPick={onPick} />)}</Divided>
        </View>
      ))}
      {groups.length === 0 && <EmptyState body={t("start.noMatch", { query: q.trim() })} />}
    </View>
  );
}

function SportRow({ k, on, onPick }: { k: SportKey; on: boolean; onPick: (k: SportKey) => void }) {
  return (
    <Press accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onPick(k)} className="min-h-12 flex-row items-center gap-3 py-2">
      <Icon icon={SPORT_ICON[sportByKey(k).glyph]} size={20} tone={on ? "foreground" : "muted-foreground"} />
      <Text className={cn(TYPE.rowTitle, "min-w-0 flex-1")} numberOfLines={1}>{sportName(k)}</Text>
      {on && <Icon icon={Check} size={18} tone="foreground" strokeWidth={2} />}
    </Press>
  );
}
