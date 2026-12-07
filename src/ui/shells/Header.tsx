import { useContext, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient as NativeGradient } from "expo-linear-gradient";
import Animated, { useAnimatedStyle, type DerivedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "../cn";
import { Glass } from "../Glass";
import { Press, type PressProps } from "../Press";
import { alpha } from "../color";
import { Ground, groundColorAt, HealthspanGround } from "../Ground";
import { Text } from "../Text";
import { useTheme } from "../theme";
import { DateSwitcher, type DateSwitcherProps } from "./DateSwitcher";
import { DotLoader } from "../DotLoader";
import { TYPE } from "../type";

// The pieces every header shares (spec §4.3, §4.4): the ground fill, the 24 px fade, the three-slot row.

/** A detail screen's centred title (spec §3.4, LN9): the body step, semibold. */
export const HEADER_TITLE = TYPE.navTitle;
/** A tab root's title (LN9): Linear's left-aligned, bold screen title. */
export const ROOT_TITLE = TYPE.screenTitle;

/**
 * A header control as Linear draws them (LN9): a 40 px glass circle inside a 44 px hit area, lifting under the finger.
 * Back, close and the info "i" use it; pass the icon as the child.
 */
export function HeaderButton({ children, className, ...press }: PressProps) {
  return (
    <Press activeScale={1.06} className={cn("size-11 items-center justify-center", className)} {...press}>
      <Glass radius={20} style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
        {children}
      </Glass>
    </Press>
  );
}
/** A header row is 44 px tall. */
export const HEADER_ROW = 44;
/** The lower 24 px fade content scrolls into. */
export const HEADER_FADE = 24;

/** The height of the header's solid part: the status-bar inset plus `rows` px of rows. */
export function useHeaderHeight(rows = HEADER_ROW) {
  return useSafeAreaInsets().top + rows;
}

/**
 * The header frame: ground fill, safe area, a 24 px fade at the bottom (no blur: the reference app fades, it does not
 * frost). It is laid over the top of a screen (absolute), so the screen's scroll content starts below `useHeaderHeight(rows) + HEADER_FADE` (<ScreenScroll> adds the fade). The fill is the ground painted at
 * the same screen position, and the fade a strip going from the ground's colour to transparent. `expanded` (a shared
 * value, px, 0 to `extra`) reveals the collapsing header's second row: a band of the ground `extra` px tall under the
 * row, faded in, with the 24 px fade moved down below it.
 *
 * Nothing here animates a layout property: the fill and the band have fixed heights, and only the band's opacity and
 * the fade's translateY change, on the UI thread. The band and fade are native gradients.
 */
export function HeaderFrame({ children, rows = HEADER_ROW, expanded, extra = 0, onHeight }: { children: ReactNode; rows?: number; expanded?: DerivedValue<number>; /** The second row's height: how far `expanded` goes. */ extra?: number; /** Told the header's resting height (safe area plus its rows), so a screen can pad its content below it. */ onHeight?: (height: number) => void }) {
  const { c } = useTheme();
  const top = useSafeAreaInsets().top;
  const solid = top + rows;
  // The fill and fade match the ground under them: on the flat Healthspan ground the gradient would leave a lighter slab.
  const flat = useContext(HealthspanGround);
  const edge = groundColorAt(c, solid, flat);
  const low = groundColorAt(c, solid + extra, flat);
  const band = useAnimatedStyle(() => ({ opacity: extra ? Math.min(1, (expanded?.value ?? 0) / extra) : 0 }));
  const fade = useAnimatedStyle(() => ({ transform: [{ translateY: expanded?.value ?? 0 }] }));
  // The fade starts from the ground at its own height: `edge` at rest, `low` once the band is out (the web masks the
  // ground itself, so it always matches). The two cross-fade as the band opens.
  const lowFade = useAnimatedStyle(() => ({ opacity: extra ? Math.min(1, (expanded?.value ?? 0) / extra) : 1 }));
  const edgeFade = useAnimatedStyle(() => ({ opacity: extra ? 1 - Math.min(1, (expanded?.value ?? 0) / extra) : 0 }));
  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 top-0 z-20">
      <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: solid, overflow: "hidden" }}>
        <Ground />
      </View>
      {extra > 0 && (
        <Animated.View pointerEvents="none" style={[{ position: "absolute", top: solid, left: 0, right: 0, height: extra }, band]}>
          <NativeGradient colors={[edge, low]} style={StyleSheet.absoluteFill} />
        </Animated.View>
      )}
      <Animated.View pointerEvents="none" style={[{ position: "absolute", top: solid, left: 0, right: 0, height: HEADER_FADE }, fade]}>
        {extra > 0 && (
          <Animated.View style={[StyleSheet.absoluteFill, edgeFade]}>
            <NativeGradient colors={[edge, alpha(edge, 0)]} style={StyleSheet.absoluteFill} />
          </Animated.View>
        )}
        <Animated.View style={[StyleSheet.absoluteFill, lowFade]}>
          <NativeGradient colors={[low, alpha(low, 0)]} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </Animated.View>
      <View pointerEvents="box-none" style={{ paddingTop: top }} onLayout={onHeight && ((e) => onHeight(e.nativeEvent.layout.height))}>
        {children}
      </View>
    </View>
  );
}

/**
 * Several header controls in one glass capsule (LN9), as Linear groups an issue's actions: 40 px tall, each control a
 * 40 px round target inside it. `actions` in reading order; each one an icon, its spoken label and what it does.
 */
export function HeaderActions({ actions }: { actions: { icon: ReactNode; label: string; onPress: () => void }[] }) {
  return (
    <Glass radius={20} style={{ height: 40, flexDirection: "row", alignItems: "center", paddingHorizontal: 2 }}>
      {actions.map((a) => (
        <Press key={a.label} accessibilityRole="button" accessibilityLabel={a.label} onPress={a.onPress} activeBg="bg-fill-hover" className="size-10 items-center justify-center rounded-full">
          {a.icon}
        </Press>
      ))}
    </Glass>
  );
}

/** A three-slot header row: left, centred title, right. */
export function HeaderRow({ left, center, right, className, tall }: { left?: ReactNode; center: ReactNode; right?: ReactNode; className?: string; tall?: boolean }) {
  return (
    <View className={cn("flex-row items-center gap-2 px-3", tall ? "min-h-11 items-start pb-1" : "h-11", className)}>
      <View className="min-w-0 flex-1 flex-row items-center justify-start">{left}</View>
      <View className="min-w-0 shrink items-center">{center}</View>
      <View className="min-w-0 flex-1 flex-row items-center justify-end">{right}</View>
    </View>
  );
}

/**
 * Health, Journal and More (spec §4.3 "Other tab roots", LN9): the title left-aligned and bold, as Linear's Inbox and My
 * issues, an optional right slot (sync status), an optional date pill under it.
 */
export function TitleHeader({ title, dateSwitcher, right, loading }: { title: string; dateSwitcher?: DateSwitcherProps; right?: ReactNode; /** While the page loads, the right slot carries the dot loader in place of the sync status. */ loading?: boolean }) {
  return (
    <HeaderFrame rows={HEADER_ROW + (dateSwitcher ? 40 : 0)}>
      <View className="h-11 flex-row items-center gap-2 pl-4 pr-3">
        <Text accessibilityRole="header" className={cn(ROOT_TITLE, "min-w-0 flex-1")} numberOfLines={1}>{title}</Text>
        <View className="shrink-0 flex-row items-center justify-end">{loading ? <DotLoader size="sm" tone="muted" /> : right}</View>
      </View>
      {dateSwitcher && (
        <View className="items-center pt-1">
          <DateSwitcher {...dateSwitcher} />
        </View>
      )}
    </HeaderFrame>
  );
}
