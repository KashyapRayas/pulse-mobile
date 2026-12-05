import { useEffect } from "react";
import { RefreshCw } from "lucide-react-native";
import { Gesture } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { cancelAnimation, Easing, runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import { i18n } from "@/i18n/config";
import { haptic } from "../haptics";
import { DURATION, EASE } from "../motion";
import { ring, useShadow } from "../shadow";
import { useTheme } from "../theme";
import { toast } from "../Toast";

// The web's pull to sync (pulse src/components/shells/AppLifecycle.tsx): pull distance is half the finger's travel, a
// pull of TRIGGER starts a sync, and the indicator follows the finger up to MAX.
const TRIGGER = 64;
const MAX = 96;
// How long the chip stays after a pull: the owner asked for 1-2 s. The sync itself shows on the band's ring in the
// header, so the chip does not wait for it.
const SHOWN_MS = 1500;
const ease = { duration: DURATION.fast, easing: EASE.standard };

/**
 * Pull down at the top of a scroll view to run `onRefresh`. Returns a pan gesture to run alongside the scroll view's
 * native gesture, and the indicator to draw over the screen. The pull counts only when the finger lands while the
 * view is at the top, as on the web.
 */
export function usePullToSync(offset: SharedValue<number>, onRefresh?: () => void | Promise<unknown>) {
  const pull = useSharedValue(0);
  const armed = useSharedValue(false);
  /** 1 for SHOWN_MS after a pull (the chip stays and spins), 0 otherwise. */
  const syncing = useSharedValue(0);
  const run = () => {
    // The hold and the retirement are one animation on the value, so a second pull restarts it and nothing outlives the screen.
    syncing.value = withSequence(withTiming(1, ease), withDelay(SHOWN_MS, withTiming(0, ease)));
    void Promise.resolve(onRefresh?.()).catch(() => toast.error(i18n.t("ui:sync.failed")));
  };
  const gesture = Gesture.Pan()
    .enabled(!!onRefresh)
    // Only a downward drag: a sideways one (a chart's scrub) or an upward one (a scroll) never becomes a pull.
    .activeOffsetY(10)
    .failOffsetX([-15, 15])
    .onBegin(() => {
      armed.value = offset.value <= 0;
    })
    .onUpdate((e) => {
      if (!armed.value) return;
      // Progressive resistance past MAX instead of a hard stop: the chip keeps giving a little, then slows.
      const raw = Math.max(0, e.translationY / 2);
      const next = raw <= MAX ? raw : MAX + (raw - MAX) * 0.2;
      // Felt as the pull crosses the point where letting go syncs: a detent catching, not a completion.
      if (pull.value < TRIGGER && next >= TRIGGER) runOnJS(haptic.select)();
      pull.value = next;
    })
    .onFinalize((e) => {
      const fire = armed.value && pull.value >= TRIGGER;
      armed.value = false;
      // Leave the finger at the speed it was moving; a nudge and a yank must not land identically.
      pull.value = withSpring(0, { duration: 260, dampingRatio: 0.8, velocity: e.velocityY / 2 });
      if (fire) runOnJS(run)();
    });
  return { gesture, indicator: onRefresh ? <PullIndicator pull={pull} syncing={syncing} /> : null };
}

/**
 * The web's indicator: a round chip with the refresh arrows, turning with the pull, then held and spinning for
 * SHOWN_MS after the pull; the header's band ring shows the sync from there.
 */
function PullIndicator({ pull, syncing }: { pull: SharedValue<number>; syncing: SharedValue<number> }) {
  const { c } = useTheme();
  const shadow = useShadow();
  const insets = useSafeAreaInsets();
  const spin = useSharedValue(0);
  // The arrows turn only while a sync is showing; a hidden chip must not run a permanent loop.
  useAnimatedReaction(
    () => syncing.value > 0,
    (on) => {
      if (on) spin.value = withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1);
      else {
        cancelAnimation(spin);
        spin.value = 0;
      }
    },
  );
  useEffect(() => () => cancelAnimation(spin), [spin]);
  const chip = useAnimatedStyle(() => {
    const at = Math.max(pull.value, syncing.value * TRIGGER);
    return { opacity: Math.min(1, at / TRIGGER), transform: [{ translateY: at / 2 }] };
  });
  const icon = useAnimatedStyle(() => ({ transform: [{ rotate: `${syncing.value > 0 ? spin.value : pull.value * 3}deg` }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", top: insets.top + 8, alignSelf: "center", zIndex: 40, width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: c["background-mid"], boxShadow: shadow("overlay", ring(c.border, { inset: false })) }, chip]}
    >
      <Animated.View style={icon}>
        <RefreshCw size={16} strokeWidth={2} color={c.foreground} />
      </Animated.View>
    </Animated.View>
  );
}
