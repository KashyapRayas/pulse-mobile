import { View } from "react-native";
import { useJournalOn } from "@/state/app";
import { Bell, CircleAlert, HeartPulse, Moon, RefreshCw, Watch } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { i18n } from "@/i18n/config";
import { formatDay, formatValue, rangeLabel } from "@/lib/format";
import { reasonCopy } from "@/lib/reasons";
import { dayHref } from "@/lib/url";
import type { ChipTone } from "@/lib/bands";
import { getIllnessInsights, type IllnessContributor, type IllnessEpisodeVM, type IllnessInsightsVM, type IllnessStatus } from "@/queries/illnessExtras";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { cn } from "@/ui/cn";
import { Icon } from "@/ui/Icon";
import { InsightCardSkeleton } from "@/ui/metrics/InsightCard";
import { StatusChip, ValueUnit } from "@/ui/metrics/primitives";
import { ReasonPlaceholder } from "@/ui/metrics/ReasonPlaceholder";
import { DetailShell } from "@/ui/shells/DetailShell";
import { EmptyState } from "@/ui/shells/EmptyState";
import { SectionShell } from "@/ui/shells/SectionShell";
import { Skeleton, SkeletonText } from "@/ui/Skeleton";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import { push } from "@/ui/navigate";
import { Press } from "@/ui/Press";
import { CardButton } from "./CardButton";
import { useDayScreen } from "./day";
import { ErrorView } from "./ErrorView";

const STATUS_TONE: Record<IllnessStatus, ChipTone> = { quiet: "optimal", watch: "warning", mild: "warning", raised: "alert", strong: "alert", unwell: "warning", suppressed: "neutral" };
const BAR_TONE: Record<IllnessStatus, string> = { quiet: "bg-optimal/35", watch: "bg-warning/60", mild: "bg-warning", raised: "bg-recovery-red", strong: "bg-recovery-red", unwell: "bg-warning", suppressed: "bg-muted-foreground" };

function SignalHero({ status }: { status: IllnessInsightsVM["status"] }) {
  const { t } = useTranslation("illness");
  const value = status.value;
  const reason = value ? null : reasonCopy(status.reason, status.nightsLeft);
  return (
    <View className="items-center gap-3 py-4">
      <View accessible accessibilityLabel={value ? t("signalAria", { score: Math.round(value.score), status: t(`status.${value.level}`) }) : reason?.long} className="items-center gap-2">
        <Text accessibilityElementsHidden className={cn("font-numeric text-giant font-bold leading-[64px] tabular-nums", !value && "text-muted-foreground")}>
          {value ? Math.round(value.score) : "--"}
          <Text className="text-display text-foreground-secondary">/100</Text>
        </Text>
        <Text accessibilityElementsHidden className="text-caption font-medium tracking-normal">{t("signalStrength")}</Text>
      </View>
      {value && <StatusChip tone={STATUS_TONE[value.level]} className="self-center">{t(`status.${value.level}`)}</StatusChip>}
      <Text className="max-w-80 text-center text-caption font-medium text-muted-foreground">{reason?.long ?? t("notSeverity")}</Text>
    </View>
  );
}

function InsightCard({ lines, status }: { lines: string[]; status: IllnessStatus | null }) {
  const { c } = useTheme();
  if (!lines.length || !status) return null;
  return (
    <Card ring={status === "raised" || status === "strong" ? c["alert-ring"] : undefined} className="gap-2 px-4 py-3">
      {lines.map((line, i) => <Text key={i} className="text-body text-foreground-secondary">{line}</Text>)}
    </Card>
  );
}

function deltaOf(c: IllnessContributor): string | null {
  if (c.delta == null) return null;
  if (c.key === "hrv" && c.deltaPct != null) return i18n.t("illness:percentFromUsual", { delta: formatValue("signedInt", c.deltaPct) });
  return i18n.t("illness:fromUsual", { delta: formatValue(c.key === "resp" || c.key === "skinTempDev" ? "signed1" : "signedInt", c.delta), unit: c.unit });
}

function Contributor({ item }: { item: IllnessContributor }) {
  const { t } = useTranslation("illness");
  const delta = deltaOf(item);
  return (
    <Press accessibilityRole="link" onPress={() => push(item.href)} className="min-h-20 flex-row items-center gap-3 py-3">
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-body font-medium">{item.label}</Text>
        <Text className="text-caption font-medium text-muted-foreground">{item.metric.value == null ? t("noReading") : (delta ?? t("noComparison"))}</Text>
        <StatusChip tone={item.contributing ? "warning" : "neutral"} className="self-start" textClassName="text-label">
          {item.metric.value == null ? t("unavailable") : item.contributing ? t("contributed") : t("notContributed")}
        </StatusChip>
      </View>
      <ValueUnit value={formatValue(item.format, item.metric.value)} unit={item.unit} className="font-numeric text-value font-bold" />
    </Press>
  );
}

function Contributors({ items }: { items: IllnessContributor[] }) {
  const { t } = useTranslation("illness");
  if (!items.length) return null;
  const hasValues = items.some((item) => item.metric.value != null);
  return (
    <SectionShell variant="section" title={t("changedTitle")}>
      <Card className="gap-0 px-4 py-1">
        {items.map((item, i) => <View key={item.key} className={cn(i > 0 && "border-t border-border")}><Contributor item={item} /></View>)}
      </Card>
      <Text className="mt-3 text-caption font-medium text-muted-foreground">{t(hasValues ? "changedCaption" : "changedCaptionEmpty")}</Text>
    </SectionShell>
  );
}

function History({ points }: { points: IllnessInsightsVM["trend"] }) {
  const { t } = useTranslation("illness");
  const hasSignals = points.some((p) => p.score != null);
  return (
    <SectionShell variant="card" title={t("historyTitle")}>
      {hasSignals ? (
        <View accessibilityLabel={t("historyAria")} className="h-20 flex-row items-end gap-[3px]">
          {points.map((p) => {
            const label = formatDay(p.day, { month: "short", day: "numeric" });
            const aria = p.score == null || !p.level ? t("historyMissingAria", { day: label }) : t("historyDayAria", { day: label, score: Math.round(p.score), status: t(`status.${p.level}`) });
            return (
              <View key={p.day} accessibilityLabel={aria} className="h-16 min-w-0 flex-1 justify-end">
                {p.score == null || !p.level ? <View className="h-1 rounded-xs bg-secondary" /> : <View className={cn("min-h-1 rounded-xs", BAR_TONE[p.level])} style={{ height: Math.max(4, p.score * 0.64) }} />}
              </View>
            );
          })}
        </View>
      ) : (
        <View className="min-h-20 items-center justify-center">
          <EmptyState icon={Moon} body={t("historyEmpty")} className="py-2" />
        </View>
      )}
      <Text className="mt-3 text-caption font-medium text-muted-foreground">{t("historyCaption")}</Text>
    </SectionShell>
  );
}

function Episode({ episode, selectedDay, isToday }: { episode: IllnessEpisodeVM; selectedDay: string; isToday: boolean }) {
  const { t } = useTranslation("illness");
  const ongoing = isToday && episode.end === selectedDay;
  return (
    <View className="gap-3 py-3">
      <View className="gap-1">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="min-w-0 flex-1 text-body font-semibold">{episode.start === episode.end ? formatDay(episode.start, { month: "short", day: "numeric" }) : rangeLabel(episode.start, episode.end)}</Text>
          {ongoing && <StatusChip tone="warning">{t("ongoing")}</StatusChip>}
          {episode.strong && <StatusChip tone="alert">{t("status.strong")}</StatusChip>}
        </View>
        <Text className="text-caption font-medium text-muted-foreground">
          {t("nights", { count: episode.days })} · {t("peak", { score: Math.round(episode.peakScore) })}{episode.contextDays > 0 ? ` · ${t("contextDays", { count: episode.contextDays })}` : ""}
        </Text>
      </View>
      {!!episode.contributors.length && <Text className="text-body text-foreground-secondary">{episode.contributors.join(", ")}</Text>}
    </View>
  );
}

function Episodes({ episodes, selectedDay, isToday }: { episodes: IllnessEpisodeVM[]; selectedDay: string; isToday: boolean }) {
  const { t } = useTranslation("illness");
  return (
    <SectionShell variant="card" title={t("episodesTitle")}>
      {episodes.length ? episodes.map((e, i) => <View key={`${e.start}-${e.end}`} className={cn(i > 0 && "border-t border-border")}><Episode episode={e} selectedDay={selectedDay} isToday={isToday} /></View>) : <EmptyState body={t("episodesEmpty")} className="py-4" />}
      <Text className="mt-3 text-caption font-medium text-muted-foreground">{t("episodesCaption")}</Text>
    </SectionShell>
  );
}

function RecoveryContext({ metric }: { metric: IllnessInsightsVM["recovery"] }) {
  const { t } = useTranslation("illness");
  const value = metric.value;
  return (
    <SectionShell variant="card" title={t("recoveryTitle")}>
      {value ? (
        <View className="flex-row items-center gap-3">
          <Icon icon={HeartPulse} size={22} tone="muted-foreground" />
          <Text className="min-w-0 flex-1 text-body text-foreground-secondary">
            {value.previousAverage == null
              ? t("recoveryNoAverage", { value: Math.round(value.value) })
              : t("recoveryComparison", { value: Math.round(value.value), average: Math.round(value.previousAverage), delta: formatValue("signedInt", value.delta) })}
          </Text>
        </View>
      ) : (
        <ReasonPlaceholder reason={metric.reason} nightsLeft={metric.nightsLeft} size="md" />
      )}
    </SectionShell>
  );
}

function Context({ vm, today }: { vm: IllnessInsightsVM; today: string }) {
  const journal = useJournalOn();
  const { t } = useTranslation("illness");
  return (
    <SectionShell variant="card" title={t("contextTitle")}>
      <View className="gap-3">
        <Text className="text-caption font-medium text-muted-foreground">{t("contextCaption")}</Text>
        {vm.context.length ? vm.context.map((entry, i) => (
          <View key={`${entry.day}-${entry.kind}-${i}`} className={cn("gap-1", i > 0 && "border-t border-border pt-3")}>
            <Text className="text-body font-medium">{entry.label}</Text>
            <Text className="text-body text-foreground-secondary">{entry.detail}</Text>
          </View>
        )) : <EmptyState body={t("contextEmpty")} className="py-4" />}
      </View>
      <View className="mt-4 gap-2">
        <CardButton href={dayHref("/log?kind=symptoms", vm.day, today)}>{t("logSymptoms")}</CardButton>
        {journal && <CardButton href={dayHref("/checkin", vm.day, today)}>{t("checkIn")}</CardButton>}
      </View>
    </SectionShell>
  );
}

function Setup({ vm }: { vm: IllnessInsightsVM }) {
  const { t } = useTranslation("illness");
  const steps: { icon: typeof Watch; text: string }[] = [
    { icon: Watch, text: t("setupWear") },
    { icon: RefreshCw, text: t("setupSync") },
    { icon: Bell, text: t("setupAlerts") },
  ];
  return (
    <SectionShell variant="card" title={t("setupTitle")}>
      <View className="gap-3">
        <Text className="text-body text-foreground-secondary">{t("setupBody")}</Text>
        <StatusChip tone={vm.setup.baselineNights >= vm.setup.requiredNights ? "optimal" : "neutral"} className="self-start">
          {t("setupProgress", { done: vm.setup.baselineNights, total: vm.setup.requiredNights })}
        </StatusChip>
      </View>
      <View className="mt-4 gap-3">
        {steps.map((step, i) => (
          <View key={i} className="flex-row items-start gap-3">
            <View className="size-8 items-center justify-center rounded-lg bg-secondary"><Icon icon={step.icon} size={18} tone="muted-foreground" /></View>
            <Text className="min-w-0 flex-1 pt-1 text-body text-foreground-secondary">{step.text}</Text>
          </View>
        ))}
      </View>
      <View className="mt-4">
        <CardButton href="/settings?s=notifications">{t("openNotifications")}</CardButton>
      </View>
    </SectionShell>
  );
}

function Safety() {
  const { t } = useTranslation("illness");
  const { c } = useTheme();
  return (
    <Card ring={c["warning-ring"]} className="flex-row items-start gap-3 px-4 py-3">
      <Icon icon={CircleAlert} size={20} tone="warning-text" />
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-body font-semibold">{t("safetyTitle")}</Text>
        <Text className="text-body text-foreground-secondary">{t("safetyBody")}</Text>
      </View>
    </Card>
  );
}

export function IllnessScreen() {
  const { t } = useTranslation("illness");
  const { data, error, reload } = useDayScreen("illness", getIllnessInsights);
  if (!data) return error ? <ErrorView detail retry={reload} /> : <IllnessLoading />;
  const { vm, today } = data;
  const status = vm.status.value?.level ?? null;
  const calibrating = vm.status.reason === "calibrating";
  return (
    <DetailShell
      title={t("title")}
      backHref={dayHref("/health/monitor", vm.day, today)}
      dateSwitcher={{ mode: "day" }}
      info={{ title: t("infoTitle"), body: t("infoBody") }}
      hero={<SignalHero status={vm.status} />}
      summary={<InsightCard lines={vm.insights} status={status} />}
      primary={
        <View className="gap-8">
          {calibrating && <Setup vm={vm} />}
          <Contributors items={vm.contributors} />
          <History points={vm.trend} />
          <Episodes episodes={vm.episodes} selectedDay={vm.day} isToday={vm.isToday} />
        </View>
      }
      footer={
        <View className="gap-8">
          <RecoveryContext metric={vm.recovery} />
          <Context vm={vm} today={today} />
          {!calibrating && vm.setup.baselineNights < vm.setup.requiredNights && <Setup vm={vm} />}
          <Safety />
          <Button variant="secondary" onPress={() => push(dayHref("/health/monitor", vm.day, today))} haptic={false}>{t("monitor")}</Button>
        </View>
      }
    />
  );
}

function IllnessLoading() {
  const { t } = useTranslation("illness");
  return (
    <DetailShell
      loading
      title={t("title")}
      dateSwitcher={{ mode: "day" }}
      hero={<View accessibilityElementsHidden className="items-center gap-3 py-4"><SkeletonText lh={64} fs={64} className="w-32" /><Text className="text-caption font-medium tracking-normal">{t("signalStrength")}</Text><Skeleton className="h-6 w-36 rounded-md" /></View>}
      summary={<InsightCardSkeleton />}
      primary={
        <View className="gap-8">
          <SectionShell variant="section" title={t("changedTitle")}>
            <Card className="gap-0 px-4 py-1">
              {Array.from({ length: 4 }, (_, i) => (
                <View key={i} className={cn("min-h-20 flex-row items-center gap-3 py-3", i > 0 && "border-t border-border")}>
                  <View className="min-w-0 flex-1 gap-2">
                    <SkeletonText lh={22} fs={15} className="w-36" />
                    <SkeletonText lh={18} fs={13} className="w-28" />
                    <Skeleton className="h-6 w-20 rounded-md" />
                  </View>
                  <SkeletonText lh={24} fs={20} className="w-12" />
                </View>
              ))}
            </Card>
            <Text className="mt-3 text-caption font-medium text-muted-foreground">{t("changedCaption")}</Text>
          </SectionShell>
          <SectionShell variant="card" title={t("historyTitle")}>
            <Skeleton className="h-20 w-full rounded-md" />
            <Text className="mt-3 text-caption font-medium text-muted-foreground">{t("historyCaption")}</Text>
          </SectionShell>
          <SectionShell variant="card" title={t("episodesTitle")}>
            <View className="gap-3">
              {Array.from({ length: 3 }, (_, i) => (
                <View key={i} className={cn("gap-2 py-3", i > 0 && "border-t border-border")}>
                  <SkeletonText lh={22} fs={15} className="w-40" />
                  <SkeletonText lh={18} fs={13} className="w-28" />
                  <SkeletonText lh={22} fs={15} className="w-52" />
                </View>
              ))}
            </View>
            <Text className="mt-3 text-caption font-medium text-muted-foreground">{t("episodesCaption")}</Text>
          </SectionShell>
        </View>
      }
      footer={
        <View className="gap-8">
          <SectionShell variant="card" title={t("recoveryTitle")}>
            <View className="flex-row items-center gap-3"><Skeleton className="size-6 rounded-md" /><SkeletonText lh={22} fs={15} className="flex-1" /></View>
          </SectionShell>
          <SectionShell variant="card" title={t("contextTitle")}>
            <View className="gap-3">
              <Text className="text-caption font-medium text-muted-foreground">{t("contextCaption")}</Text>
              <SkeletonText lh={22} fs={15} className="w-44" />
              <SkeletonText lh={22} fs={15} className="w-32" />
            </View>
            <View className="mt-4 gap-2"><Skeleton className="h-12 w-full rounded-xl" /><Skeleton className="h-12 w-full rounded-xl" /></View>
          </SectionShell>
          <Card className="flex-row items-start gap-3 px-4 py-3">
            <Skeleton className="size-5 rounded-md" />
            <View className="flex-1 gap-2"><SkeletonText lh={22} fs={15} className="w-44" /><SkeletonText lh={22} fs={15} className="w-full" /><SkeletonText lh={22} fs={15} className="w-2/3" /></View>
          </Card>
        </View>
      }
    />
  );
}
