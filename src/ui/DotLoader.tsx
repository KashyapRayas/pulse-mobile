// A linear dot-matrix loader: a row of small square cells with a shaded block cursor sweeping across it, as a
// terminal's cursor crosses a matrix. One component for both places a loader shows without a number: the header of a
// tab root while its page loads, and the coach chat while it thinks, works or streams.
//
// Motion is transform and opacity only, on the UI thread (Reanimated), and stands still under reduced motion: the row
// stays as a faint dotted rule. The cursor enters and leaves outside the row, so the loop's restart is invisible.
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { cn } from "./cn";

/** One cursor pass, left to right: quick enough to read as working, slow enough to follow. Constant motion, so the curve is linear. */
const SWEEP_MS = 1100;
/** The cells are 3 px (inline) or 4 px (header) squares, 3 or 4 px apart. */
const SIZES = {
  sm: { cell: 3, gap: 3, count: 9 },
  md: { cell: 4, gap: 4, count: 12 },
} as const;
/** The tones a loader takes: the coach blue in the chat, a quiet grey in a page header. */
const TONE = {
  coach: "bg-coach",
  muted: "bg-muted-foreground",
  foreground: "bg-foreground",
} as const;

export type DotLoaderProps = {
  size?: keyof typeof SIZES;
  tone?: keyof typeof TONE;
  /** Overrides the size's default cell count. */
  count?: number;
  className?: string;
};

/** The cursor and its trail: the head at full strength and three steps fading behind it. */
const TRAIL = [0, 1, 2, 3] as const;
const TRAIL_OPACITY = [1, 0.5, 0.28, 0.14];

export function DotLoader({ size = "sm", tone = "coach", count, className }: DotLoaderProps) {
  const reduced = useReducedMotion();
  const { cell, gap, count: fallback } = SIZES[size];
  const cells = count ?? fallback;
  const step = cell + gap;
  const width = cells * cell + (cells - 1) * gap;
  // The head starts two cells before the row and ends two cells past it, so it never pops in or out on screen.
  const travel = width - cell + 2 * step;
  const v = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    v.set(withRepeat(withTiming(1, { duration: SWEEP_MS, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(v);
  }, [reduced, v]);
  const cursor = useAnimatedStyle(() => ({ transform: [{ translateX: -2 * step + v.get() * travel }] }));
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn("overflow-hidden", className)}
      style={{ width, height: cell + 2 }}
    >
      <View className="flex-row" style={{ paddingTop: 1 }}>
        {Array.from({ length: cells }, (_, i) => (
          <View key={i} className={cn(TONE[tone], "rounded-[1px]", reduced ? "opacity-40" : "opacity-20")} style={{ width: cell, height: cell, marginRight: i < cells - 1 ? gap : 0 }} />
        ))}
      </View>
      {!reduced && (
        // The cursor is a block two pixels taller than the cells, as a text caret is; its trail sits on the cells' line.
        <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: cell, height: cell + 2 }, cursor]}>
          {TRAIL.map((k) => (
            <View key={k} className={cn(TONE[tone], "rounded-[1px]")} style={{ position: "absolute", left: 0, top: k ? 1 : 0, width: cell, height: k ? cell : cell + 2, opacity: TRAIL_OPACITY[k], transform: [{ translateX: -k * step }] }} />
          ))}
        </Animated.View>
      )}
    </View>
  );
}
