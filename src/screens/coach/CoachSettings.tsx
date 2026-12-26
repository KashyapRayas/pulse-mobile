// Coach settings `/coach/settings` (spec §7.21 Settings › Coach), ported from pulse src/app/(app)/coach/CoachSettings.tsx
// via halo: Provider, Model and the key as ••••last4; Change, Remove key, Delete chats, Turn off; and About you, up to
// 500 characters of the person's own notes for the coach. Without consent or a provider, the setup steps instead.
// Built as the other Settings sections are: one `SectionShell` card per group, kit `Button`s under the content (16 px
// above the group, 8 px between), the destructive ones outlined in red, and Turn off, the biggest, apart at the foot.
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { i18n } from "@/i18n/config";
import { MAX_NOTES } from "@/coach/instructions";
import { providerLabel, providerOf } from "@/coach/providers";
import { useCoachSetup } from "@/coach/session";
import { deleteAllChats, removeProvider, setAutoAnalysis, setConsent, setInstructions } from "@/coach/storage";
import { Button } from "@/ui/Button";
import { Text } from "@/ui/Text";
import { toast } from "@/ui/Toast";
import { DetailShell } from "@/ui/shells/DetailShell";
import { SectionShell } from "@/ui/shells/SectionShell";
import { ConfirmDialog, HINT, ROW, ROW_LABEL, ROW_RULE, ROW_VALUE, SwitchRow, TextField } from "@/screens/settings/controls";
import { cn } from "@/ui/cn";
import { ConnectProvider, Consent } from "./CoachSetup";
import { noteSaver } from "./noteSaver";

const failed = () => toast.error(i18n.t("coach:settings.saveFailed"));

function Row({ label, value, first }: { label: string; value: string; first?: boolean }) {
  return (
    <View className={cn(ROW, !first && ROW_RULE)}>
      <Text className={ROW_LABEL}>{label}</Text>
      <Text className={ROW_VALUE}>{value}</Text>
    </View>
  );
}

function Notes({ saved }: { saved: string | null }) {
  const { t } = useTranslation("coach");
  const [text, setText] = useState(saved ?? "");
  const latest = useRef(text);
  const [save] = useState(() => noteSaver(saved, setInstructions, failed));
  // Blur saves, and so does leaving: Back hides the keyboard without a blur, and unmounting fires none.
  useEffect(() => () => save(latest.current), [save]);
  return (
    <View className="gap-3">
      <Text className={HINT}>{t("settings.aboutHint")}</Text>
      <TextField
        accessibilityLabel={t("settings.aboutYou")}
        value={text}
        onChangeText={(v) => {
          latest.current = v;
          setText(v);
        }}
        onBlur={() => save(text)}
        multiline
        maxLength={MAX_NOTES}
        placeholder={t("settings.aboutPlaceholder")}
      />
    </View>
  );
}

type Confirm = "key" | "chats" | "off" | null;

export function CoachSettings() {
  const { t } = useTranslation("coach");
  const setup = useCoachSetup();
  const [changing, setChanging] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [pending, setPending] = useState(false);

  // The person's own server: its address shows, and it may have no key to remove.
  const custom = providerOf(setup?.provider)?.custom;
  const run = async (fn: () => Promise<unknown>, done: string) => {
    setPending(true);
    try {
      await fn();
      toast.success(done);
    } catch {
      failed();
    }
    setPending(false);
    setConfirm(null);
  };
  const DIALOG = {
    key: custom
      ? { title: t("settings.disconnectTitle"), description: t("settings.disconnectBody"), label: t("settings.disconnect"), go: () => run(removeProvider, t("settings.disconnected")) }
      : { title: t("settings.removeKeyTitle"), description: t("settings.removeKeyBody"), label: t("settings.removeKey"), go: () => run(removeProvider, t("settings.keyRemoved")) },
    chats: { title: t("settings.deleteChatsTitle"), description: t("settings.deleteChatsBody"), label: t("settings.deleteChats"), go: () => run(deleteAllChats, t("settings.chatsDeleted")) },
    off: { title: t("settings.turnOffTitle"), description: t("settings.turnOffBody"), label: t("settings.turnOff"), go: () => run(async () => (await removeProvider(), await setConsent(false)), t("settings.turnedOff")) },
  } as const;

  const body =
    setup === undefined ? null : !setup.consent ? (
      <Consent />
    ) : !setup.provider || changing ? (
      <ConnectProvider current={setup} onSaved={() => setChanging(false)} onCancel={changing ? () => setChanging(false) : undefined} />
    ) : (
      <View className="gap-6">
        {/* info={false}: a card titled "Activities" would otherwise pick up the metric explanation of that name. */}
        <SectionShell variant="card" title={t("settings.provider")} info={false}>
          <Row first label={t("settings.provider")} value={providerLabel(setup.provider)} />
          <Row label={t("settings.model")} value={setup.model ?? ""} />
          {!!custom && <Row label={t("settings.server")} value={setup.baseUrl ?? ""} />}
          <Row label={t("settings.apiKey")} value={setup.last4 ? `••••${setup.last4}` : custom ? t("settings.none") : t("settings.notSaved")} />
          {/* Stacked, not side by side: "Schlüssel entfernen" and its kin do not fit half a card at 360 px in one 44 px line. */}
          <View className="mt-4 gap-2">
            <Button variant="secondary" onPress={() => setChanging(true)}>
              {t("settings.change")}
            </Button>
            <Button variant="outline" textClassName="text-recovery-red-text" onPress={() => setConfirm("key")}>
              {custom ? t("settings.disconnect") : t("settings.removeKey")}
            </Button>
          </View>
        </SectionShell>
        <SectionShell variant="card" title={t("settings.aboutYou")} info={false}>
          <Notes key={setup.instructions ?? ""} saved={setup.instructions} />
        </SectionShell>
        <SectionShell variant="card" title={t("settings.activities")} info={false}>
          <SwitchRow rule={false} label={t("settings.analyze")} hint={t("settings.analyzeHint")} value={setup.autoAnalysis} onChange={(on) => void setAutoAnalysis(on).catch(failed)} />
        </SectionShell>
        <SectionShell variant="card" title={t("settings.chats")} info={false}>
          <Text className={HINT}>{t("settings.chatsHint")}</Text>
          <Button variant="outline" className="mt-4" textClassName="text-recovery-red-text" onPress={() => setConfirm("chats")}>
            {t("settings.deleteChats")}
          </Button>
        </SectionShell>
        {/* The biggest action (it removes the key and the consent) apart from the rest, last, as Delete everything is. */}
        <View className="pt-2">
          <Button variant="outline" textClassName="text-recovery-red-text" onPress={() => setConfirm("off")}>
            {t("settings.turnOff")}
          </Button>
        </View>
      </View>
    );

  const d = confirm && DIALOG[confirm];
  return (
    <DetailShell
      title={t("settingsTitle")}
      backHref="/more"
      loading={setup === undefined}
      primary={
        <View>
          {body}
          <ConfirmDialog open={!!d} title={d?.title ?? ""} description={d?.description ?? ""} confirmLabel={d?.label ?? ""} pendingLabel={t("settings.saving")} pending={pending} onCancel={() => setConfirm(null)} onConfirm={() => void d?.go()} />
        </View>
      }
    />
  );
}
