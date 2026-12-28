// Settings › App (display: theme, units and clock; notifications). Ported from pulse (app)/settings/SettingsView.tsx (Appearance), SettingsClient
// `ThemePicker` and AppSettings.tsx. The theme is system, light or dark, kept on the device (AsyncStorage `pulse.theme`, applied
// at launch by src/state/app.ts boot). The notification toggles live in Settings › Notifications & background
// (NotificationsSection.tsx); this section links there.
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { colorScheme } from "nativewind";
import { Bell, Monitor, Moon, Sun } from "lucide-react-native";
import { saveTheme, type Theme } from "@/actions/preferences";
import { displayPrefs, type UnitSystem } from "@/lib/units";
import { i18n, LANGUAGES, PSEUDO, REVIEWED, showPseudo, type LanguageChoice } from "@/i18n/config";
import { readChoice } from "@/i18n/language";
import { rememberTheme, setDisplay, setJournal, setLanguage, useApp, useJournalOn } from "@/state/app";
import { toast } from "@/ui/Toast";
import { LinkList } from "@/ui/shells/LinkList";
import { SectionShell } from "@/ui/shells/SectionShell";
import { setShakeEnabled, setTelemetryEnabled, shakeSetting, telemetryEnabled } from "@/lib/telemetry";
import { WidgetSettings } from "./WidgetSettings";
import { SelectRow, SwitchRow, type SelectOption } from "./controls";

// The labels resolve when a row draws (never at import), so a language switch reaches them.
const themes = (): SelectOption<Theme>[] => [
  { value: "system", label: i18n.t("settings:app.themeSystem"), icon: Monitor },
  { value: "light", label: i18n.t("settings:app.themeLight"), icon: Sun },
  { value: "dark", label: i18n.t("settings:app.themeDark"), icon: Moon },
];

const units = (): SelectOption<UnitSystem>[] => [
  { value: "metric", label: i18n.t("settings:app.unitsMetric"), detail: i18n.t("settings:app.unitsMetricDetail") },
  { value: "imperial", label: i18n.t("settings:app.unitsImperial"), detail: i18n.t("settings:app.unitsImperialDetail") },
];

const hours = (): SelectOption<"24" | "12">[] => [
  { value: "24", label: i18n.t("settings:app.hours24"), detail: i18n.t("settings:app.hours24Detail") },
  { value: "12", label: i18n.t("settings:app.hours12"), detail: i18n.t("settings:app.hours12Detail") },
];

const languageOptions = (): SelectOption<LanguageChoice>[] => [
  { value: "auto", label: i18n.t("settings:app.languagePhone") },
  ...LANGUAGES.map((l) => ({ value: l.code, label: REVIEWED.has(l.code) ? l.name : i18n.t("settings:app.languageBeta", { name: l.name }) })),
  // Development builds only: English wrapped and padded, to find copy that is not in keys and layouts that overflow.
  ...(showPseudo ? [{ value: PSEUDO, label: "Pseudo (dev)" } as const] : []),
];

/** The language (kept on the device): the phone's, or one of Pulse's. Every screen redraws in it at once. */
function LanguageRow() {
  const { t } = useTranslation("settings");
  const [choice, setChoice] = useState<LanguageChoice>("auto");
  useEffect(() => void readChoice().then(setChoice), []);
  return (
    <SelectRow
      rule
      label={t("app.language")}
      value={choice}
      options={languageOptions()}
      onChange={(v) => {
        setChoice(v);
        void setLanguage(v);
      }}
    />
  );
}

/**
 * The theme (kept on the device), the units and the clock (kept in the profile; every screen redraws in them at once,
 * src/lib/units.ts), each a row whose choices open in a dropdown.
 */
function DisplayRows({ initialTheme }: { initialTheme: Theme }) {
  const { t } = useTranslation("settings");
  const [theme, setTheme] = useState(initialTheme);
  const display = useApp((a) => a.profile?.display) ?? displayPrefs();
  return (
    <View>
      <SelectRow
        label={t("app.theme")}
        value={theme}
        options={themes()}
        onChange={(v) => {
          setTheme(v);
          colorScheme.set(v);
          rememberTheme(v);
          void saveTheme(v);
        }}
      />
      <SelectRow rule label={t("app.units")} value={display.units} options={units()} onChange={(u) => void setDisplay({ ...display, units: u })} />
      <SelectRow rule label={t("app.clock")} value={String(display.hours) as "24" | "12"} options={hours()} onChange={(h) => void setDisplay({ ...display, hours: h === "12" ? 12 : 24 })} />
      <LanguageRow />
    </View>
  );
}

/**
 * Privacy: error reports (src/lib/telemetry.ts, docs/telemetry.md), on by default; off stops them at once. Under them,
 * the shake to report switch, shown only while reports are on (feedback goes the same way).
 */
function Privacy() {
  const { t } = useTranslation("settings");
  const [enabled, setEnabled] = useState(true);
  const [shake, setShake] = useState(true);
  useEffect(() => void telemetryEnabled().then(setEnabled), []);
  useEffect(() => void shakeSetting().then(setShake), []);
  return (
    <SectionShell variant="card" title={t("app.privacy")}>
      <SwitchRow
        rule={false}
        label={t("app.errorReports")}
        hint={t("app.errorReportsHint")}
        value={enabled}
        onChange={(on) => {
          setEnabled(on);
          void setTelemetryEnabled(on);
        }}
      />
      {enabled && (
          <SwitchRow
            label={t("app.shakeToReport")}
            hint={t("app.shakeToReportHint")}
            value={shake}
            onChange={(on) => {
              setShake(on);
              void setShakeEnabled(on);
            }}
          />
      )}
    </SectionShell>
  );
}

/**
 * The journal's workflow, shown or hidden (docs/features/journal-switch.md). Nothing is deleted and it flips back, so it
 * asks for no confirmation; the hint says what goes and that the entries stay.
 */
function Journal() {
  const { t } = useTranslation("settings");
  const shown = useJournalOn();
  return (
    <SectionShell variant="card" title={t("app.journal")}>
      <SwitchRow rule={false} label={t("app.journalShow")} hint={t("app.journalHint")} value={shown} onChange={(on) => void setJournal(on).then((saved) => saved || toast.error(t("app.journalSaveFailed")))} />
    </SectionShell>
  );
}

export function AppSettings() {
  const { t } = useTranslation("settings");
  const theme = useApp((a) => a.theme);
  return (
    <>
      <SectionShell variant="card" title={t("app.display")}>
        <DisplayRows initialTheme={theme} />
      </SectionShell>
      <Journal />
      <WidgetSettings />
      <Privacy />
      <LinkList title={t("app.group")} rows={[{ icon: Bell, label: t("app.notificationsLink"), href: "/settings?s=notifications" }]} />
    </>
  );
}
