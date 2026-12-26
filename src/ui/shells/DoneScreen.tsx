import { useEffect, useRef } from "react";
import { AccessibilityInfo, View } from "react-native";
import Animated, { Easing, FadeIn, Keyframe, useReducedMotion } from "react-native-reanimated";
import { Check } from "lucide-react-native";
import { haptic } from "../haptics";
import { Text } from "../Text";
import { useTheme } from "../theme";
import { DURATION } from "../motion";

/** How long the confirmation stays before the task closes. */
export const DONE_MS = 1600;
/** With a screen reader on, long enough to speak "Saved. Have a great day!" before the page leaves. */
export const DONE_READER_MS = 4000;

/** The ring arrives as a material object (0.92 with a 6 px rise), never from scale 0: it is 120 px across. */
const DONE_IN = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.92 }, { translateY: 6 }] },
  100: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }], easing: Easing.bezier(0.16, 1, 0.3, 1) },
}).duration(320);

/**
 * The reference app's confirmation after a full-screen task saves ("SAVED / Have a great day!", "SUCCESS"): a green
 * ring with a check, a caps title and one line, and a success haptic. It closes itself after `DONE_MS`.
 */
export function DoneScreen({ title, body, onDone }: { title: string; body: string; onDone: () => void }) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const done = useRef(onDone);
  const said = useRef(`${title}. ${body}`);
  useEffect(() => {
    done.current = onDone;
    said.current = `${title}. ${body}`;
  });
  useEffect(() => {
    haptic.success();
    // `alert` is only a role description on Android: nothing speaks it, and Save (the focused control) has just gone.
    // So a screen reader is told the outcome, and given the time to say it. Without one the close is as before.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let mounted = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .catch(() => false)
      .then((reader) => {
        if (!mounted) return;
        if (reader) AccessibilityInfo.announceForAccessibility(said.current);
        timer = setTimeout(() => done.current(), reader ? DONE_READER_MS : DONE_MS);
      });
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, []);
  return (
    <View accessibilityRole="alert" className="flex-1 items-center justify-center gap-6 px-6 pb-16">
      <Animated.View entering={reduce ? undefined : DONE_IN}>
        <View className="size-30 items-center justify-center rounded-full border-[5px] border-optimal">
          <Check size={48} color={c["optimal-text"]} strokeWidth={2.5} />
        </View>
      </Animated.View>
      <Animated.View entering={reduce ? undefined : FadeIn.delay(100).duration(DURATION.enter)}>
        <View className="items-center gap-2">
          <Text className="text-value font-medium leading-7 tracking-normal">{title}</Text>
          <Text className="text-center text-body text-muted-foreground">{body}</Text>
        </View>
      </Animated.View>
    </View>
  );
}
