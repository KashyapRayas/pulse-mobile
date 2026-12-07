// A dot-matrix loader: a small rounded tile holding a 3×3 matrix of dots, with a white three-dot comet running
// clockwise around the perimeter. It is the terminal-cursor idea at the size a header or a chat line can carry: a
// square, a matrix, one lit cursor and its shade.
//
// Each perimeter dot is one step of the loop; only opacity changes, on the UI thread (Reanimated), and the loop stands
// still under reduced motion (a static head and its two-step tail).
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { cn } from "./cn";

/** One full lap of the comet. Eight steps of 150 ms: quick enough to read as working, slow enough to follow. */
const LAP_MS = 1200;
/** The matrix: 3 px dots 3 px apart in the smaller tile, 4 px dots 4 px apart in the larger. */
const SIZES = {
  sm: { dot: 3, gap: 3, tile: 21 },
  md: { dot: 4, gap: 4, tile: 28 },
} as const;
/** Where the dots sit, in matrix cells: the perimeter clockwise from the top left, then the centre. */
const CELLS = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
  [2, 2],
  [1, 2],
  [0, 2],
  [0, 1],
  [1, 1],
] as const;
/** The centre is the ninth cell and never runs; its index is outside the eight perimeter steps. */
const CENTRE = 8;
/** A lit head, one dimmer step behind it, one more, and the resting dots. */
const SHADE = [1, 0.55, 0.3] as const;
const REST = 0.14;

export type DotLoaderProps = {
  size?: keyof typeof SIZES;
  className?: string;
};

function Dot({ v, i, reduced, dot, step }: { v: SharedValue<number>; i: number; reduced: boolean; dot: number; step: number }) {
  const opacity = useAnimatedStyle(() => {
    if (i === CENTRE) return { opacity: REST };
    // The static reduced-motion state: the head at the top left and the two cells behind it clockwise.
    if (reduced) return { opacity: i === 0 ? SHADE[0] : i === 7 ? SHADE[1] : i === 6 ? SHADE[2] : REST };
    // Step the head around the eight perimeter cells, then shade the two cells it has just left.
    const head = Math.floor(v.get() * 8) % 8;
    const behind = (head - i + 8) % 8;
    return { opacity: SHADE[behind] ?? REST };
  });
  const [col, row] = CELLS[i];
  return <Animated.View className="absolute rounded-full bg-foreground" style={[{ left: col * step, top: row * step, width: dot, height: dot }, opacity]} />;
}

export function DotLoader({ size = "sm", className }: DotLoaderProps) {
  const reduced = useReducedMotion();
  const { dot, gap, tile } = SIZES[size];
  const step = dot + gap;
  const grid = dot * 3 + gap * 2;
  const v = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    v.set(withRepeat(withTiming(1, { duration: LAP_MS, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(v);
  }, [reduced, v]);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn("items-center justify-center rounded-[6px] border border-foreground/10 bg-foreground/[0.03]", className)}
      style={{ width: tile, height: tile }}
    >
      <View style={{ width: grid, height: grid }}>
        {CELLS.map((_, i) => (
          <Dot key={i} v={v} i={i} reduced={reduced} dot={dot} step={step} />
        ))}
      </View>
    </View>
  );
}
