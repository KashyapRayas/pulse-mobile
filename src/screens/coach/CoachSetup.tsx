// Coach setup (spec §7.21 Setup), ported from pulse src/app/(app)/coach/CoachSetup.tsx via halo: "Before you start"
// with Allow, then "Connect your AI provider": provider pills, the API key, the model (pre-filled), and Test and save,
// which stores the key only after one tiny request with it worked.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";
import { ArrowUpRight } from "lucide-react-native";
import { PROVIDERS, providerOf } from "@/coach/providers";
import { testDeviceKey } from "@/coach/session";
import { saveProvider, setConsent, type CoachSetup } from "@/coach/storage";
import { Button } from "@/ui/Button";
import { cn } from "@/ui/cn";
import { FIELD_ERROR } from "@/ui/Field";
import { Icon } from "@/ui/Icon";
import { Press } from "@/ui/Press";
import { Text } from "@/ui/Text";
import { TYPE } from "@/ui/type";
import { BODY, Field, HINT, TextField } from "@/screens/settings/controls";

// A heading inside a detail screen is a section title; the 24 px screen title belongs to the tab roots, and here it was
// larger than the page's own 17 px title.
const HEADING = cn(TYPE.section, "text-foreground");

const BULLETS = ["consentSend", "consentTerms", "consentLocal", "consentAccuracy"] as const;

export function Consent() {
  const { t } = useTranslation("coach");
  const [error, setError] = useState<string | null>(null);
  return (
    <View className="gap-4">
      <Text accessibilityRole="header" className={HEADING}>
        {t("setup.consentTitle")}
      </Text>
      <View className="gap-3">
        {BULLETS.map((b) => (
          <View key={b} className="flex-row">
            <Text className="w-5 text-body text-coach-text">•</Text>
            <Text className="flex-1 text-body text-foreground">{t(`setup.${b}`)}</Text>
          </View>
        ))}
      </View>
      {!!error && <Text className={FIELD_ERROR}>{error}</Text>}
      <Button onPress={() => void setConsent(true).catch(() => setError(t("setup.consentFailed")))}>{t("setup.allow")}</Button>
    </View>
  );
}

/** Provider, key and model; `onSaved` runs after the key is stored (settings closes its form), `onCancel` adds a way out. */
export function ConnectProvider({ current, onSaved, onCancel }: { current: CoachSetup; onSaved?: () => void; onCancel?: () => void }) {
  const { t } = useTranslation("coach");
  const [provider, setProvider] = useState(providerOf(current.provider)?.id ?? PROVIDERS[0].id);
  const p = providerOf(provider)!;
  const [model, setModel] = useState(current.provider === provider && current.model ? current.model : p.model);
  const [key, setKey] = useState("");
  const [server, setServer] = useState(current.baseUrl ?? "");
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (id: string) => {
    setProvider(id as typeof provider);
    setModel(providerOf(id)!.model);
    setError(null);
  };
  const save = async () => {
    setTesting(true);
    setError(null);
    const r = await testDeviceKey({ provider, model, apiKey: key, baseUrl: server });
    if (!r.ok) {
      setTesting(false);
      return setError(r.error);
    }
    try {
      await saveProvider(r);
      setKey("");
      onSaved?.();
    } catch {
      setError(t("setup.keySaveFailed"));
    }
    setTesting(false);
  };

  return (
    <View className="gap-4">
      <View className="gap-2">
        <Text accessibilityRole="header" className={HEADING}>
          {t("setup.connectTitle")}
        </Text>
        <Text className={BODY}>{t("setup.connectBody")}</Text>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel={t("setup.providerLabel")} className="flex-row flex-wrap gap-2">
        {PROVIDERS.map((x) => {
          const on = x.id === provider;
          return (
            <Press
              key={x.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => pick(x.id)}
              className={cn("h-11 justify-center rounded-full border px-4", on ? "border-coach/60 bg-secondary" : "border-border")}
            >
              <Text className={cn("text-meta font-semibold", on ? "text-foreground" : "text-foreground-secondary")}>{x.label}</Text>
            </Press>
          );
        })}
      </View>
      {p.custom && (
        <Field label={t("setup.serverLabel")} hint={t("setup.serverHint")}>
          <TextField accessibilityLabel={t("setup.serverLabel")} value={server} onChangeText={setServer} autoCapitalize="none" autoCorrect={false} spellCheck={false} keyboardType="url" maxLength={300} placeholder="http://192.168.1.20:11434/v1" />
        </Field>
      )}
      <Field label={t("setup.keyLabel")} hint={p.custom ? t("setup.keyHintOptional") : t("setup.keyHint")} optional={p.custom}>
        <TextField accessibilityLabel={t("setup.keyLabel")} value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" autoCorrect={false} spellCheck={false} maxLength={500} placeholder={current.last4 && current.provider === provider ? `••••${current.last4}` : t("setup.keyPlaceholder")} />
      </Field>
      {!!p.keyUrl && (
        // 44 px to touch, the arrow says it opens outside the app, as the link rows in More do.
        <Press accessibilityRole="link" onPress={() => void Linking.openURL(p.keyUrl!).catch(() => {})} className="min-h-11 flex-row items-center gap-1 self-start">
          <Text className="text-meta font-semibold text-coach-text">{t("setup.getKey", { provider: p.label })}</Text>
          <Icon icon={ArrowUpRight} size={14} tone="coach-text" strokeWidth={2} />
        </Press>
      )}
      <Field label={t("setup.modelLabel")} hint={t("setup.modelHint")}>
        <TextField accessibilityLabel={t("setup.modelLabel")} value={model} onChangeText={setModel} autoCapitalize="none" autoCorrect={false} spellCheck={false} maxLength={120} />
      </Field>
      {!!error && (
        <Text accessibilityRole="alert" className={FIELD_ERROR}>
          {error}
        </Text>
      )}
      {/* The actions are one group (8 px between), and the caption that explains them sits 12 px under it. */}
      <View className="gap-3">
        <View className="gap-2">
          <Button disabled={testing || (p.custom ? !server.trim() : !key.trim())} onPress={() => void save()}>
            {testing ? t("setup.testing") : t("setup.testAndSave")}
          </Button>
          {onCancel && (
            <Button variant="secondary" onPress={onCancel}>
              {t("settings.cancel")}
            </Button>
          )}
        </View>
        <Text className={HINT}>{p.custom ? t("setup.checkServer") : t("setup.checkKey")}</Text>
      </View>
    </View>
  );
}
