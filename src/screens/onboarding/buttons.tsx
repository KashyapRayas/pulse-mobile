// Onboarding's buttons, stacked as Linear's sign-in choices (LN12): full-width, 48 px, 8 px apart, so the gaps between them
// are equal. Connect is an outline button with Health Connect's official icon, so the step reads as Health Connect's; a
// second choice ("Explore with sample data") is a filled secondary button; a way out ("Not now") is a text button
// under them. Labels are 16 px, the app's row size, so each is the kit's Button in the size its variant names.
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { Button } from "@/ui/Button";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import { HealthConnectMark } from "@/ui/HealthConnectMark";

/** "Connect Health Connect": an outline button with the Google Health mark (Fitbit data reaches Health Connect through the Google Health app), label in the foreground token. */
export function ConnectButton({ label, pending, onPress }: { label?: string; pending?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const { t } = useTranslation("onboarding");
  return (
    <Button variant="outline" haptic busy={pending} className="h-12 w-full" onPress={onPress}>
      {pending ? <ActivityIndicator size="small" color={c.foreground} /> : <HealthConnectMark size={20} />}
      <Text className="text-body font-semibold text-foreground">{label ?? t("connect.button")}</Text>
    </Button>
  );
}

/** A second choice beside Connect ("Explore with sample data"): full-width, filled, the same 48 px. */
export function SecondaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Button variant="secondary" className="h-12 w-full" disabled={disabled} onPress={onPress} textClassName="text-body font-semibold text-foreground">
      {label}
    </Button>
  );
}

/** A way out under the buttons ("Not now", "Start workout"): text only, a 48 px tall target. */
export function TextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <View className="items-center">
      <Button variant="ghost" className="h-12 px-4" disabled={disabled} onPress={onPress} textClassName="text-body font-medium text-foreground-secondary">
        {label}
      </Button>
    </View>
  );
}
