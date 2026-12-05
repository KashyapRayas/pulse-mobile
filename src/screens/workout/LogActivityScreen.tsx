// Log a past activity `/workout/log?d=2026-10-05&type=strength`: the sport, when it started, how long it took and an
// optional title, (Pulse's "workout detected" prompt opens it filled in: `start=2026-10-05T18:30&minutes=54&guess=badminton,tennis`) saved to Health Connect (so Google Health shows it too) and imported back like any workout. Its Strain
// and zones come from the band's heart rate in that window. The check is manualWorkout.ts; the save is the recorder's.
import { useState, useSyncExternalStore } from "react";
import { Pressable, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { checkDraft, draftFor, isLogType, overlapping, type LogDraft, type LogType, type ManualWorkout } from "@/live/manualWorkout";
import { sportByKey } from "@/core/algorithms/sports";
import { sportName } from "@/lib/sportName";
import { SPORT_ICON } from "@/ui/icons";
import { Icon } from "@/ui/Icon";
import { workoutRecorder } from "@/live/workoutRecorder";
import { clock } from "@/lib/format";
import { localDay } from "@/lib/time";
import { activityHref, parseDay } from "@/lib/url";
import { exerciseName, type ExerciseRow } from "@/queries/common";
import { DateTimeField } from "@/screens/log/DateTimeField";
import { Chips, Field, FormAlert, Input } from "@/screens/log/fields";
import { wallNow } from "@/screens/log/form";
import { ConfirmDialog } from "@/screens/settings/controls";
import { useScreen } from "@/screens/useScreen";
import { appStore, dataChanged, useApp } from "@/state/app";
import { Button } from "@/ui/Button";
import { SportPicker } from "./SportPicker";
import { recentTypes } from "./picker";
import { haptic } from "@/ui/haptics";
import { CAPTION } from "@/ui/metrics/primitives";
import { goBack } from "@/ui/navigate";
import { TaskPage, TaskSection } from "@/ui/shells/TaskPage";
import { Text } from "@/ui/Text";
import { cn } from "@/ui/cn";
import { TYPE } from "@/ui/type";
import { toast } from "@/ui/Toast";

export function LogActivityScreen() {
  const { t } = useTranslation("workouts");
  const { d, type, start, minutes, guess } = useLocalSearchParams<{ d?: string; type?: string; start?: string; minutes?: string; guess?: string }>();
  const recorder = useSyncExternalStore(workoutRecorder.subscribe, workoutRecorder.getSnapshot, workoutRecorder.getSnapshot);
  const demo = useApp((s) => s.source) === "demo";
  const { data: vm } = useScreen(
    async (ctx) => ({ timeZone: ctx.timeZone, exercises: await ctx.store.allExercises() }),
    ["workoutLog", d],
  );
  const [draft, setDraft] = useState<LogDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<{ workout: ManualWorkout; other: ExerciseRow } | null>(null);
  // The clock when the form opened, not the query's: a cached result shown on a later visit carries the time it was read.
  const [now] = useState(() => Math.floor(Date.now() / 1000));

  if (!vm)
    return (
      <TaskPage title={t("log.title")}>
        <View className="h-40" />
      </TaskPage>
    );

  const today = localDay(now, vm.timeZone);
  const suggested = (guess ?? "").split(",").filter(isLogType).slice(0, 3);
  const first = draftFor(parseDay(d, today).d, today, vm.timeZone, now, isLogType(type) ? type : (suggested[0] ?? ""));
  // From the "workout detected" prompt: the start and length it noticed, to check and save.
  const noticed = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start ?? "") && /^\d{1,4}$/.test(minutes ?? "");
  const form = draft ?? (noticed ? { ...first, start: start!, minutes: minutes! } : first);
  const set = <K extends keyof LogDraft>(k: K) => (v: LogDraft[K]) => {
    setDraft({ ...form, [k]: v });
    setError(null);
  };

  const save = async (workout: ManualWorkout) => {
    setConfirm(null);
    setSaving(true);
    setError(null);
    const hcId = await workoutRecorder.logManual(workout, vm.timeZone);
    setSaving(false);
    if (!hcId) {
      haptic.error();
      const code = workoutRecorder.getSnapshot().error;
      setError(t(code === "healthPermission" || code === "healthUnavailable" ? `log.errors.${code}` : "log.errors.failed"));
      return;
    }
    dataChanged();
    toast.success(t("log.saved"));
    // The activity page once the import has it (it does unless the read-back failed); else back where the form opened.
    const imported = await appStore().allExercises().then((all) => all.some((e) => e.id === hcId)).catch(() => false);
    if (imported) router.replace(activityHref(hcId) as Href);
    else goBack();
  };

  const submit = () => {
    const r = checkDraft(form, vm.timeZone, Math.floor(Date.now() / 1000));
    if (!r.ok) {
      haptic.error();
      return setError(t(`log.problems.${r.problem}`));
    }
    // Health Connect merges only same-sport copies that start and end within a minute, so ask before a second one.
    const [other] = overlapping(r.workout, vm.exercises);
    if (other) return setConfirm({ workout: r.workout, other });
    void save(r.workout);
  };

  const choose = (k: LogType) => {
    set("type")(k);
    setPicking(false);
  };
  const otherName = (e: ExerciseRow) => exerciseName(e);

  if (picking)
    return (
      <TaskPage title={t("log.pick")}>
        <SportPicker value={form.type} recent={recentTypes(recorder.history, 4, true)} suggested={suggested} onPick={choose} />
      </TaskPage>
    );

  return (
    <TaskPage
      title={t("log.title")}
      description={t("log.description")}
      footer={
        <>
          {demo && <FormAlert>{t("log.demo")}</FormAlert>}
          {!!error && <FormAlert>{error}</FormAlert>}
          <Button onPress={submit} disabled={saving || demo}>
            {saving ? t("log.saving") : t("actions.save", { ns: "common" })}
          </Button>
        </>
      }
    >
      <View className="gap-6 pt-2">
        <Section title={t("log.activity")}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("log.sportA11y", { name: form.type ? sportName(form.type) : t("log.pick") })}
            onPress={() => setPicking(true)}
            className="min-h-12 flex-row items-center gap-3 rounded-lg px-1 py-2 active:bg-accent"
          >
            {form.type ? <Icon icon={SPORT_ICON[sportByKey(form.type).glyph]} size={20} tone="foreground" /> : null}
            <Text className={cn(TYPE.rowTitle, "min-w-0 flex-1", !form.type && "text-muted-foreground")} numberOfLines={1}>{form.type ? sportName(form.type) : t("log.pick")}</Text>
            <Icon icon={ChevronRight} size={18} tone="muted-foreground" />
          </Pressable>
          {noticed && (
            <View className="gap-2">
              <Text className={CAPTION}>{t("log.detectedBody", { minutes: form.minutes })}</Text>
              {suggested.length > 0 && <Chips label={t("log.likely")} options={suggested.map((k) => [k, sportName(k)] as const)} value={form.type} onChange={(v) => set("type")(v as LogType | "")} />}
            </View>
          )}
        </Section>
        <Section title={t("log.when")}>
          <Field label={t("log.start")}>
            <DateTimeField label={t("log.start")} mode="datetime" value={form.start} max={wallNow(vm.timeZone)} onChange={set("start")} />
          </Field>
          <Field label={t("log.duration")} hint={t("log.minutesHint")}>
            <Input accessibilityLabel={t("log.duration")} inputMode="numeric" maxLength={4} value={form.minutes} onChangeText={set("minutes")} className="text-body tabular-nums" returnKeyType="done" />
          </Field>
        </Section>
        <Section title={t("log.details")}>
          <Field label={t("log.name")} hint={t("log.optional")}>
            <Input accessibilityLabel={t("log.name")} inputMode="text" maxLength={60} placeholder={form.type ? sportName(form.type) : undefined} value={form.title} onChangeText={set("title")} className="text-body" returnKeyType="done" />
          </Field>
          <Text className={CAPTION}>{t("log.strainNote")}</Text>
        </Section>
      </View>
      <ConfirmDialog
        open={!!confirm}
        title={t("log.overlapTitle")}
        description={confirm ? t("log.overlapBody", { name: otherName(confirm.other), start: clock(confirm.other.startTs * 1000, vm.timeZone), end: clock(confirm.other.endTs * 1000, vm.timeZone) }) : ""}
        confirmLabel={t("log.saveAnyway")}
        pendingLabel={t("log.saving")}
        pending={saving}
        confirmVariant="primary"
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && void save(confirm.workout)}
      />
    </TaskPage>
  );
}

/** A caps heading over its controls, as the Log's sheets. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-3">
      <TaskSection>{title}</TaskSection>
      {children}
    </View>
  );
}
