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
import { activityNote, saveActivityNote, type ActivityNote, type CoachSetup } from "@/coach/storage";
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
  // The bar always says what it asks. A summary, once made, stays: it is kept with the activity and its chat, so coming
  // back shows the same words and nothing is asked of the provider twice. A slow or failed request leaves the ask line.
  const [note, setNote] = useState<ActivityNote | null>(null);
  useEffect(() => {
    let live = true;
    const a = { kind, id };
    activityNote(a).then((saved) => {
      if (!live) return;
      setNote(saved);
      if (saved?.text || saved?.chatId || !auto) return;
      deviceActivityGlance(a).then(
        (r) => {
          const text = r?.trim();
          if (!text) return;
          if (live) setNote((cur) => ({ ...cur, text }));
          void saveActivityNote(a, { text });
        },
        () => {},
      );
    });
    return () => { live = false; };
  }, [kind, id, auto]);
  const inset = useSafeAreaInsets().bottom
  return (
    <View pointerEvents="box-none" className="absolute left-4 right-4" style={{ bottom: Math.max(inset + 12, 24) }}>
      <Press
        activeScale={0.98}
        accessibilityRole="link"
        accessibilityLabel={note?.text ? t("activity.spokenText", { text: note.text }) : ask}
        onPress={() => {
          // Once asked, the bar opens that chat: no second question, no second answer.
          if (note?.chatId) return push(`/coach?c=${note.chatId}&${activity.kind}=${encodeURIComponent(activity.id)}`);
          const params = new URLSearchParams({ q: question, send: "1", [activity.kind]: activity.id, n: generateId() })
          if (note?.text) params.set("preview", note.text)
          push(`/coach?${params}`)
        }}
      >
        <Glass radius={RADIUS["4xl"]} className="min-h-14 flex-row items-center gap-3 py-2 pl-2 pr-3">
          <CoachGlyph />
          <Text accessibilityElementsHidden className="min-w-0 flex-1 text-body font-medium text-foreground" numberOfLines={2}>
            {note?.text ?? ask}
          </Text>
          <Icon icon={ChevronUp} size={20} tone="foreground-secondary" strokeWidth={2} />
        </Glass>
      </Press>
    </View>
  )
}

/** The bar at its tallest (glyph and two lines of text); the pad below adds its air and the safe-area inset. */
const BAR = 68

/** The bottom padding a page needs when the coach bar takes the foot of the screen (it floats there, not in the flow). */
export function useCoachBarPad() {
  const inset = useSafeAreaInsets().bottom
  return Math.max(inset + 12, 24) + BAR + 16
}
