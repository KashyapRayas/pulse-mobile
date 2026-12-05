// The web's Sonner toasts (pulse components/ui/sonner.tsx, `toast.success` / `toast.error` from "sonner"), once for the
// whole app. `toast.success(text)` works from anywhere (a sheet that has just closed); <ToastHost /> is mounted once in
// AppProviders. As Sonner with the web's config: popover fill and text, a 1 px border, a 16 px icon in the text colour
// (success and error alike: no rich colours), 13 px / 500 text, 16 px padding, the full width of a phone less its 16 px
// offset, at the foot. One is shown at a time, in arrival order: successes for 4 s, errors for 8 s, and a tap dismisses
// either (an error's only channel must not disappear before it is read).
import { useEffect, useSyncExternalStore } from "react";
import { View } from "react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { CircleCheck, OctagonX } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { haptic } from "./haptics";
import { Icon } from "./Icon";
import { usePanelStyle } from "./Panel";
import { Press } from "./Press";
import { Text } from "./Text";
import { DURATION } from "./motion";
import { LineIcon } from "./LineIcon";

type Kind = "success" | "error";
type Item = { id: number; kind: Kind; text: string };

/** Success clears itself; an error stays long enough to read, and either can be tapped away. */
const SHOWN_MS: Record<Kind, number> = { success: 4000, error: 8000 };
/** How many toasts can wait behind the one on screen. */
const MAX_QUEUE = 3;
let queue: Item[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

const show = (kind: Kind, text: string) => {
  const next = { id: ++seq, kind, text };
  // Keep the toast on screen and the newest pending one; a burst of four drops the second-oldest, never the first.
  queue = queue.length >= MAX_QUEUE ? [...queue.slice(0, MAX_QUEUE - 1), next] : [...queue, next];
  emit();
};

const dismiss = (id: number) => {
  queue = queue.filter((t) => t.id !== id);
  emit();
};

/** Sonner's `toast`: the success haptic or the error haptic goes with it. */
export const toast = {
  success: (text: string) => {
    haptic.success();
    show("success", text);
  },
  error: (text: string) => {
    haptic.error();
    show("error", text);
  },
};

export function ToastHost() {
  const t = useSyncExternalStore(subscribe, () => queue[0] ?? null);
  const reduce = useReducedMotion();
  const panel = usePanelStyle({ ring: null, shadow: "toast" });
  // At the top, under the header row: a toast at the foot covered a page's Save button and the chat's composer, and hid
  // behind the keyboard (LN11).
  const top = useSafeAreaInsets().top + 56;
  // One message at a time, in arrival order; each retires on its own timer or on a tap.
  useEffect(() => {
    if (!t) return;
    const id = t.id;
    const timer = setTimeout(() => dismiss(id), SHOWN_MS[t.kind]);
    return () => clearTimeout(timer);
  }, [t]);
  if (!t) return null;
  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 px-4" style={{ top }}>
      <Animated.View key={t.id} entering={reduce ? undefined : FadeInDown.duration(DURATION.base)} className="max-w-full self-center">
        <Press
          accessibilityRole="alert"
          accessibilityLiveRegion={t.kind === "error" ? "assertive" : "polite"}
          onPress={() => dismiss(t.id)}
          className="flex-row items-start gap-2 rounded-2xl border border-border bg-popover py-3 pl-3 pr-4"
          style={panel}
        >
          <LineIcon step="meta"><Icon icon={t.kind === "success" ? CircleCheck : OctagonX} size={18} tone={t.kind === "success" ? "optimal-text" : "recovery-red-text"} strokeWidth={2} /></LineIcon>
          <Text className="shrink text-meta font-medium text-popover-foreground">{t.text}</Text>
        </Press>
      </Animated.View>
    </View>
  );
}
