// The app pane: how every popup presents itself, after Linear's phone app (docs/features/app-panes.md). A detached card
// held 8 pt off the screen's sides and foot, 32 pt corners (the radius measured off Linear's display-options sheet), a
// grabber, a 48 pt header with the close at the left and the title centred, over a light scrim that leaves the app
// readable instead of blacking it out. It is still a native <Modal>, so the OS back gesture closes it and focus returns
// to the opener.
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Extrapolation, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { cn } from "./cn";
import { haptic } from "./haptics";
import { Icon } from "./Icon";
import { DURATION, EASE } from "./motion";
import { usePanelStyle } from "./Panel";
import { paneScrimHidden, shouldClosePane } from "./pane";
import { Press } from "./Press";
import { Text } from "./Text";
import { TYPE } from "./type";

/** Up quickly with the least give: a touch under critical damping, settled in about a quarter second. */
const PANE_RISE = { damping: 36, stiffness: 520, mass: 0.7 } as const;
/** Back into place after a drag that did not close the pane. */
const PANE_SETTLE = { damping: 26, stiffness: 340, mass: 0.8 } as const;
/** The pane floats this far off the screen's sides and foot (Linear: 8 pt). */
const PANE_GAP = 8;

export type AppPaneProps = {
  open: boolean;
  onClose: () => void;
  /** The edge the pane is flush to: a detached sheet from the foot, or the calendar hanging from the top. Default `bottom`. */
  edge?: "top" | "bottom";
  /** The header's centred title, 17 px semibold, as Linear's sheets. */
  title?: string;
  /** A muted line under the title. */
  subtitle?: string;
  /** The pane's own top bar, in place of the title row; rendered under the grabber. */
  header?: ReactNode;
  /** The close circle. Off for a confirmation or a dismissal, whose actions are their own way out. */
  closeButton?: boolean;
  /** While false the scrim, the drag and Back do not close it (a confirmation that is working). */
  dismissible?: boolean;
  /** After the exit has played: focus a field under it, reset its body. */
  onClosed?: () => void;
  /** A light tap as it arrives, as the coach's sheet had. Off for the info and confirmation panes. */
  haptic?: boolean;
  /** Buttons under the content, held out of the scroll. */
  footer?: ReactNode;
  /** Hold the body out of a scroll view (the calendar's grid scrolls nothing). Default true. */
  scroll?: boolean;
  /** Padding of the body. The calendar draws its own and passes `p-0`. */
  bodyClassName?: string;
  children: ReactNode;
};

/**
 * The one frame every popup uses. It mounts when it opens and unmounts once its exit has played, so a closed pane is
 * nothing at all: no animated styles and no gesture held for the life of a screen.
 */
export function AppPane({ open, ...props }: AppPaneProps) {
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  if (!shown) return null;
  return (
    <Pane
      open={open}
      {...props}
      onGone={() => {
        setShown(false);
        props.onClosed?.();
      }}
    />
  );
}

function Pane({
  open,
  onClose,
  edge = "bottom",
  title,
  subtitle,
  header,
  closeButton = true,
  dismissible = true,
  haptic: buzz,
  footer,
  scroll = true,
  bodyClassName = "px-4",
  children,
  onGone,
}: AppPaneProps & { onGone: () => void }) {
  const { t } = useTranslation("common");
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const panel = usePanelStyle({ ring: "popover-ring" });
  const p = useSharedValue(0);
  const drag = useSharedValue(0);
  // A pane on its way out cannot be caught: cancelling its exit would leave it on screen with `open` false.
  const leaving = useSharedValue(false);
  // Until the pane is measured its height is taken as the window's, so the first frame starts fully below the screen.
  const height = useSharedValue(useWindowDimensions().height);
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  }, [onGone]);
  const finish = () => gone.current();

  useEffect(() => {
    leaving.set(!open);
    if (open) {
      drag.set(0);
      if (buzz) haptic.select();
      p.set(reduced ? withTiming(1, { duration: DURATION.fast }) : withSpring(1, PANE_RISE));
    } else {
      p.set(
        withTiming(0, { duration: DURATION.fast, easing: EASE.inQuick }, (done) => {
          if (done) runOnJS(finish)();
        }),
      );
    }
  }, [open, reduced, p, drag, leaving, buzz]);

  const grab = useSharedValue(0);
  // A top pane closes upward: its drag is mirrored so the same rule (distance or flick) serves both edges.
  const dir = edge === "bottom" ? 1 : -1;
  const pan = Gesture.Pan()
    .enabled(dismissible)
    .activeOffsetY(edge === "bottom" ? 10 : -10)
    .failOffsetX([-24, 24])
    .onStart(() => {
      if (leaving.get()) return;
      // Catching the pane mid-flight: stop its springs and hold it where the finger found it.
      cancelAnimation(drag);
      cancelAnimation(p);
      p.set(1);
      grab.set(drag.get());
    })
    .onUpdate((e) => {
      // Toward the exit follows the finger; the other way gives a little, as a rubber band.
      const n = (grab.get() + e.translationY) * dir;
      drag.set((n > 0 ? n : n * 0.15) * dir);
    })
    .onEnd((e) => {
      if (leaving.get()) return;
      const total = (grab.get() + e.translationY) * dir;
      if (shouldClosePane(total, e.velocityY * dir, height.value)) runOnJS(onClose)();
      else drag.set(withSpring(0, { ...PANE_SETTLE, velocity: e.velocityY }));
    });

  const dim = useAnimatedStyle(() => ({ opacity: p.value * interpolate(Math.abs(drag.value), [0, height.value], [1, 0.4], Extrapolation.CLAMP) }));
  const card = useAnimatedStyle(() => {
    const away = height.value + (edge === "bottom" ? insets.bottom : insets.top) + 24;
    // Reduced motion fades instead of sliding, but a drag still follows the finger.
    if (reduced) return { opacity: p.value, transform: [{ translateY: drag.value }] };
    const y = edge === "bottom" ? (1 - p.value) * away + drag.value : -(1 - p.value) * away;
    return { transform: [{ translateY: y }] };
  });

  // Linear's sheet header: the close at the left, the title centred, an empty 36 px twin at the right so the title sits
  // on the pane's axis. It grows with its muted line, 8 px above and below; the body starts 16 px under it (spec §4.8).
  // Without a close (a confirmation, a dismissal) there is nothing to balance, so the title takes the full width and
  // wraps: a destructive question is never cut short. The close is drawn 36 px and touched 44 px (hitSlop 4).
  const bar = (
    <View>
      {edge === "bottom" && <View className="mt-1.5 h-1 w-9 self-center rounded-full bg-border" />}
      {header !== undefined ? (
        header
      ) : title || closeButton ? (
        <View className={cn("min-h-12 flex-row items-center py-2", closeButton ? "px-3" : "px-4")}>
          {closeButton && (
            <Press
              accessibilityRole="button"
              accessibilityLabel={t("actions.close")}
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              onPress={onClose}
              activeBg="bg-fill-hover"
              activeScale={0.92}
              className="size-9 items-center justify-center rounded-full bg-secondary"
            >
              <Icon icon={X} size={16} tone="foreground-secondary" strokeWidth={2} />
            </Press>
          )}
          <View className={cn("min-w-0 flex-1 gap-1", closeButton && "px-2")}>
            {!!title && (
              <Text accessibilityRole="header" numberOfLines={closeButton ? 2 : undefined} className={cn("text-center text-popover-foreground", TYPE.navTitle)}>
                {title}
              </Text>
            )}
            {!!subtitle && (
              <Text numberOfLines={2} className="text-center text-meta text-muted-foreground">
                {subtitle}
              </Text>
            )}
          </View>
          {closeButton && <View className="size-9" />}
        </View>
      ) : null}
    </View>
  );

  // Every pane with a header keeps 16 px of air between it and its body; a foot takes the body's 12 px instead.
  const scrimHidden = paneScrimHidden(closeButton, !!footer);
  const hasHeader = edge === "bottom" && (header !== undefined || !!title || closeButton);
  const body = (
    <>
      {scroll ? (
        <ScrollView style={styles.shrink} contentContainerClassName={bodyClassName} contentContainerStyle={{ paddingTop: hasHeader ? 16 : 0, paddingBottom: footer ? 0 : 24 }} showsVerticalScrollIndicator={false} bounces={false}>
          {children}
        </ScrollView>
      ) : (
        <View className={bodyClassName}>{children}</View>
      )}
      {!!footer && (
        <View className="gap-2 px-4 pt-3" style={{ paddingBottom: 16 }}>
          {footer}
        </View>
      )}
    </>
  );

  return (
    <Modal visible transparent animationType="none" onRequestClose={() => dismissible && onClose()} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, dim]}>
          {dismissible ? (
            <Pressable
              accessible={!scrimHidden}
              importantForAccessibility={scrimHidden ? "no" : "auto"}
              accessibilityRole="button"
              accessibilityLabel={t("actions.close")}
              onPress={onClose}
              className="flex-1 bg-dim-soft"
            />
          ) : (
            <View className="flex-1 bg-dim-soft" />
          )}
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          onLayout={(e) => height.set(e.nativeEvent.layout.height)}
          className={cn("absolute overflow-hidden bg-popover", edge === "bottom" ? "rounded-5xl" : "rounded-b-5xl")}
          style={[
            edge === "bottom" ? { left: PANE_GAP, right: PANE_GAP, bottom: insets.bottom + PANE_GAP } : { left: 0, right: 0, top: 0 },
            { maxHeight: "80%" },
            panel,
            card,
          ]}
        >
          {edge === "bottom" ? <GestureDetector gesture={pan}>{bar}</GestureDetector> : bar}
          {/* A top pane has no handle: a pull up anywhere on it closes it, the way it came in. */}
          {edge === "top" ? (
            <GestureDetector gesture={pan}>
              <View>{body}</View>
            </GestureDetector>
          ) : (
            body
          )}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 }, shrink: { flexShrink: 1 } });
