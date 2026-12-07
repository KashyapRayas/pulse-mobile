import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { View } from "react-native"
import { ChevronUp } from "lucide-react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Mark } from "@/ui/brand"
import { Glass } from "@/ui/Glass"
import { Gradient } from "@/ui/Gradient"
import { Icon } from "@/ui/Icon"
import { Text } from "@/ui/Text"
import { useTheme } from "@/ui/theme"
import { deviceActivityGlance } from "@/coach/session"
import { generateId } from "ai"
import { push } from "@/ui/navigate"
import { Press } from "@/ui/Press";
import { RADIUS } from "@/ui/radius";

import type { CoachActivity } from "@/coach/activity";
import type { CoachSetup } from "@/coach/storage";
import { coachReady } from "@/coach/providers";
import { useDataVersion } from "../useScreen";

function CoachGlyph() {
  const { c } = useTheme()
  return (
    <View accessibilityElementsHidden className="size-7 shrink-0 overflow-hidden rounded-full p-px">
      <Gradient from={c["insight-from"]} to={c["insight-to"]} angle="xy" />
      <View className="flex-1 items-center justify-center rounded-full bg-background">
        <Mark size={14} />
      </View>
    </View>
  )
}

export function ActivityCoach({ activity, question, setup }: { activity: CoachActivity; question: string; setup: CoachSetup | undefined }) {
  const version = useDataVersion();
  const { i18n } = useTranslation("coach");
  if (!coachReady(setup)) return null;
  return <Glance key={JSON.stringify([activity, version, i18n.language, setup])} activity={activity} question={question} auto={setup?.autoAnalysis ?? true} />;
}

function Glance({ activity, question, auto }: { activity: CoachActivity; question: string; auto: boolean }) {
  const { t } = useTranslation("coach");
  const ask = t(activity.kind === "workout" ? "activity.ask" : "activity.askSleep");
  const { kind, id } = activity;
  // The bar always says what it asks. An analysis, when the setting is on and one arrives, takes the text over;
  // nothing ever waits on it, so a slow or failed request leaves the ask line standing.
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!auto) return;
    let live = true;
    deviceActivityGlance({ kind, id }).then(
      (r) => live && setText(r?.trim() ? r : null),
      () => {},
    );
    return () => { live = false; };
  }, [kind, id, auto]);
  const inset = useSafeAreaInsets().bottom
  return (
    <View pointerEvents="box-none" className="absolute left-4 right-4" style={{ bottom: Math.max(inset + 12, 24) }}>
      <Press
        activeScale={0.98}
        accessibilityRole="link"
        accessibilityLabel={text ? t("activity.spokenText", { text }) : ask}
        onPress={() => {
          const params = new URLSearchParams({ q: question, send: "1", [activity.kind]: activity.id, n: generateId() })
          if (text) params.set("preview", text)
          push(`/coach?${params}`)
        }}
      >
        <Glass radius={RADIUS["4xl"]} className="min-h-14 flex-row items-center gap-3 py-2 pl-2 pr-3">
          <CoachGlyph />
          <Text accessibilityElementsHidden className="min-w-0 flex-1 text-body font-medium text-foreground" numberOfLines={2}>
            {text ?? ask}
          </Text>
          <Icon icon={ChevronUp} size={20} tone="foreground-secondary" strokeWidth={2} />
        </Glass>
      </Press>
    </View>
  )
}

/** The bar's own height (glyph, two lines) with its 12 pt of air: the room a page keeps clear at its foot. */
const BAR = 68

/** The bottom padding a page needs when the coach bar takes the foot of the screen (it floats there, not in the flow). */
export function useCoachBarPad() {
  const inset = useSafeAreaInsets().bottom
  return Math.max(inset + 12, 24) + BAR + 16
}
