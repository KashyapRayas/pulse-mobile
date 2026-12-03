// "Dismiss journal?" (journal-15): a confirmation over the check-in, as an app pane (docs/features/app-panes.md). Its
// copy and buttons are the web's; the frame is the shared pane, a native <Modal> under it so the back gesture keeps editing.
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { View } from "react-native";
import { Check } from "lucide-react-native";
import { AppPane } from "@/ui/AppPane";
import { Button } from "@/ui/Button";
import { cn } from "@/ui/cn";
import { Press } from "@/ui/Press";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

/** "Don't show me this message again", kept for the session. ponytail: the web keeps it on the device; that needs a settings key (src/data/repos/settings.ts), a shared file. */
let quiet = false;
export const dismissIsQuiet = () => quiet;

export function DismissDialog({ open, onKeep, onDismiss }: { open: boolean; onKeep: () => void; onDismiss: () => void }) {
  const { c } = useTheme();
  const { t } = useTranslation("journal");
  const [checked, setChecked] = useState(false);
  return (
    <AppPane
      open={open}
      onClose={onKeep}
      title={t("dismiss.title")}
      closeButton={false}
      onClosed={() => setChecked(false)}
      footer={
        <View className="gap-2">
          <Button className="h-12" textClassName="text-body font-semibold" onPress={onKeep}>
            {t("dismiss.keep")}
          </Button>
          <Button
            variant="secondary"
            className="h-12"
            textClassName="text-body font-medium text-recovery-red-text"
            onPress={() => {
              if (checked) quiet = true;
              onDismiss();
            }}
          >
            {t("dismiss.confirm")}
          </Button>
        </View>
      }
    >
      <View className="gap-4">
        <Text className="text-body text-foreground-secondary">{t("dismiss.body")}</Text>
        <Press accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => setChecked(!checked)} className="min-h-11 flex-row items-center gap-3">
          <View className={cn("size-5 items-center justify-center rounded-md border", checked ? "border-primary bg-primary" : "border-input")}>{checked && <Check size={12} color={c["primary-foreground"]} strokeWidth={3} />}</View>
          <Text className="shrink text-body">{t("dismiss.again")}</Text>
        </Press>
      </View>
    </AppPane>
  );
}
