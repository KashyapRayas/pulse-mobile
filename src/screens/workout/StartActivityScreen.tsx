// Start an activity `/workout/start` (docs/workout-tracker/whoop-ui.md § Pre-start; the look is docs/features/workout-design.md):
// WHOOP's flow on Pulse's kit. The task page's ground and header carry Back, the sport and the caret; the body is the
// app's live heart-rate hero (the beating heart, the bpm, the Live pill and the last two minutes, as Health › Heart rate
// draws them), the band to connect to when it is not live, and one card for the Strain Target. The primary button pins
// to the foot like every task page's. The caret opens the sport picker.
import { MISSING, valueRange } from "@/lib/format";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Linking, View } from "react-native";
import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { arcPath } from "@/ui/charts/geometry";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Icon } from "@/ui/Icon";
import { BeatingHeart, LivePill, LiveTrace } from "@/ui/metrics/LiveHeartRate";
import { CAPTION } from "@/ui/metrics/primitives";
import { Text } from "@/ui/Text";
import { TYPE } from "@/ui/type";
import { HeaderButton } from "@/ui/shells/Header";
import { TaskPage } from "@/ui/shells/TaskPage";
import { Switch } from "@/screens/settings/controls";
import { FormAlert } from "@/screens/log/fields";
import { queryCtx, useApp } from "@/state/app";
import { useLiveBle } from "@/state/liveBle";
import { workoutRecorder } from "@/live/workoutRecorder";
import type { SportKey } from "@/core/algorithms/sports";
import { sportName } from "@/lib/sportName";
import { loadWorkoutStart, type WorkoutStart } from "@/live/workoutStart";
import { exerciseWriteAllowed } from "@/health/connect";
import { haptic } from "@/ui/haptics";
import { zonePosition } from "@/live/activityView";
import { workoutNativeAvailable } from "../../../modules/pulse-workouts";
import { useTheme } from "@/ui/theme";
import { recentTypes } from "./picker";
import { SportPicker } from "./SportPicker";

export function StartActivityScreen() {
  const { t } = useTranslation("workouts");
  const state = useSyncExternalStore(workoutRecorder.subscribe, workoutRecorder.getSnapshot, workoutRecorder.getSnapshot);
  const band = useLiveBle();
  const profile = useApp((s) => s.profile);
  const recent = useMemo(() => recentTypes(state.history), [state.history]);
  // The last sport by default, as WHOOP opens on the most recent one.
  const [picked, setPicked] = useState<SportKey | null>(null);
  const type = picked ?? recent[0] ?? "walk";
  const [picking, setPicking] = useState(false);
  const [targetOn, setTargetOn] = useState(true);
  const [start, setStart] = useState<WorkoutStart | null>(null);
  // From the tap until the recorder answers (the Health Connect sheet comes first): a second tap does nothing. The ref
  // closes it within one frame (two taps can both see the state before it re-renders); the state dims the button.
  const startingRef = useRef(false);
  const [starting, setStarting] = useState(false);
  const live = band.status === "live" && band.bpm !== null;

  useEffect(() => { void workoutRecorder.refresh(); }, []);
  useEffect(() => {
    let on = true;
    void loadWorkoutStart(queryCtx()).then((s) => { if (on) setStart(s); }).catch(() => {});
    return () => { on = false; };
  }, [profile]);
  // A workout already running opens on its live screen, as WHOOP's app locks to it.
  useEffect(() => { if (state.active) router.replace("/workout/live" as Href); }, [state.active]);

  const begin = async () => {
    if (!start || startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    try {
      // Asked here, while a screen is open, so Finish can save the workout to Health Connect; recording works without it.
      await exerciseWriteAllowed(true);
      // The state.active effect above opens the live screen, and only while this screen is still up.
      if (await workoutRecorder.start(type, { ...start, target: targetOn ? start.target : null })) haptic.success();
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  };

  const target = start?.target ?? null;
  const ready = live && !!start && !state.busy && !starting && workoutNativeAvailable;
  const caret = (
    <HeaderButton accessibilityRole="button" accessibilityLabel={t("start.choose", { name: sportName(type) })} onPress={() => setPicking((p) => !p)}>
      <Icon icon={picking ? ChevronUp : ChevronDown} size={20} tone="foreground" strokeWidth={2} />
    </HeaderButton>
  );

  if (picking)
    return (
      <TaskPage title={sportName(type)} action={caret}>
        <SportPicker value={type} recent={recent} onPick={(k) => { setPicked(k); setPicking(false); }} />
      </TaskPage>
    );

  return (
    <TaskPage
      title={sportName(type)}
      action={caret}
      footer={
        <>
          {!!state.error && (
            <FormAlert>{t(`recorder.errors.${state.error}`, { defaultValue: t("recorder.errors.commandFailed") })}</FormAlert>
          )}
          {state.error === "notificationPermission" && (
            <Button variant="ghost" onPress={() => void Linking.openSettings()}>{t("recorder.notificationSettings")}</Button>
          )}
          <Button disabled={!ready} onPress={() => void begin()}>{t(state.busy ? "start.starting" : "start.start")}</Button>
        </>
      }
    >
      <View className="gap-6 pt-2">
        <HeartHero band={band} maxHr={start?.strainSetup.maxHr ?? null} />
        {!live && <Connect band={band} />}
        <Card className="px-4">
          <View className="flex-row items-center gap-3">
            <TargetRing value={target?.[0] ?? null} on={targetOn} />
            <View className="min-w-0 flex-1">
              <Text className={TYPE.rowTitle}>{t("start.strainTarget")}</Text>
              <Text className="font-numeric text-value font-semibold text-foreground">
                {target ? valueRange(Math.round(target[0]), `${Math.round(target[1])}%`) : MISSING}
              </Text>
            </View>
            <Switch value={targetOn && !!target} disabled={!target} onValueChange={setTargetOn} label={t("start.strainTarget")} />
          </View>
        </Card>
      </View>
    </TaskPage>
  );
}

/** The live heart rate as the rest of the app draws it: a beating heart, the bpm at the giant step, the Live pill, the zone and the last two minutes. */
function HeartHero({ band, maxHr }: { band: ReturnType<typeof useLiveBle>; maxHr: number | null }) {
  const { t } = useTranslation("workouts");
  const live = band.status === "live" && band.bpm !== null;
  const bpm = live ? band.bpm : null;
  return (
    <View className="w-full items-center gap-3 py-4">
      <View
        accessible
        accessibilityLabel={bpm === null ? t("start.noBpm") : t("start.bpmA11y", { bpm })}
        className="flex-row items-center gap-3"
      >
        <BeatingHeart bpm={bpm ?? 60} live={live} size={30} />
        <Text className="font-numeric text-giant font-bold text-foreground">
          {bpm === null ? MISSING : bpm}
          <Text className="font-numeric text-value font-semibold text-foreground-secondary">{" "}{t("live.bpm")}</Text>
        </Text>
      </View>
      {live && <LivePill name={band.device?.name ?? null} className="self-center" />}
      {bpm !== null && maxHr !== null && <Text className={CAPTION}>{t("live.zone", { zone: zonePosition(bpm, maxHr).zone })}</Text>}
      {live && <LiveTrace history={band.history} />}
    </View>
  );
}

/** Without a live band: the hint, the bands Pulse remembers, and the search (the hero's "--" says why). */
function Connect({ band }: { band: ReturnType<typeof useLiveBle> }) {
  const { t } = useTranslation("workouts");
  const known = [band.remembered, ...band.found].filter((d, i, all): d is NonNullable<typeof d> => !!d && all.findIndex((x) => x?.id === d.id) === i);
  const busy = band.status === "connecting" || band.status === "scanning";
  return (
    <Card className="gap-3 px-4">
      <Text className={TYPE.rowSub}>{band.status === "connecting" ? t("start.connecting") : t("recorder.sharingHint")}</Text>
      {known.length > 0 && (
        <View className="gap-2">
          {known.map((d) => (
            <Button key={d.id} variant="outline" disabled={busy} onPress={() => void band.connect(d.id)}>
              {d.name ?? t("recorder.sensor")}
            </Button>
          ))}
        </View>
      )}
      <Button variant="secondary" disabled={busy} onPress={() => void band.scan()}>
        {t(band.status === "scanning" ? "recorder.scanning" : "recorder.findSensor")}
      </Button>
      {!!band.error && <Text accessibilityLiveRegion="polite" className="text-meta text-recovery-red-text">{band.error}</Text>}
    </Card>
  );
}

/** The small ring left of the target value: filled to the target's low end, WHOOP's partial ring. */
function TargetRing({ value, on }: { value: number | null; on: boolean }) {
  const { c } = useTheme();
  const r = 11;
  const share = value !== null && on ? Math.min(1, value / 100) : 0;
  return (
    <Svg width={28} height={28}>
      <Circle cx={14} cy={14} r={r} stroke={c["dial-track"]} strokeWidth={2.5} fill="none" />
      {share > 0 && <Path d={arcPath(14, 14, r, 0, share * 359.9)} stroke={c.strain} strokeWidth={2.5} fill="none" />}
    </Svg>
  );
}
