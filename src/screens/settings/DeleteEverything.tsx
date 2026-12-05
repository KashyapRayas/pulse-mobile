// Settings › Profile › Delete everything. The web's "Delete account" at the foot of Account (a dialog in place of the
// password) without an account: the confirmation is entered twice in place of the password, then every row and setting
// is deleted and the app goes back to onboarding (src/state/app.ts reset). The button is the kit's destructive outline
// (src/ui/Button.tsx `outline` in red), as the coach's Disconnect and Forget band use.
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { View } from "react-native";
import { reset } from "@/state/app";
import { Button } from "@/ui/Button";
import { ConfirmDialog } from "./controls";

export function DeleteEverything() {
  const { t } = useTranslation("settings");
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => {
    if (pending) return;
    setStep(0);
    setError(null);
  };
  const run = async () => {
    setPending(true);
    setError(null);
    try {
      // On success the gate closes and onboarding shows; only a failure comes back here.
      await reset();
    } catch {
      setError(t("delete.failed"));
    }
    setPending(false);
  };
  return (
    <>
      <View className="pt-6">
        {/* The kit's destructive outline, as the coach's Disconnect and Forget band use it. */}
        <Button variant="outline" haptic textClassName="text-recovery-red-text" onPress={() => setStep(1)}>
          {t("delete.button")}
        </Button>
      </View>
      <ConfirmDialog
        open={step === 1}
        title={t("delete.title")}
        description={t("delete.description")}
        confirmLabel={t("delete.button")}
        pendingLabel={t("delete.button")}
        pending={false}
        onCancel={close}
        onConfirm={() => setStep(2)}
      />
      <ConfirmDialog
        open={step === 2}
        title={t("delete.titleFinal")}
        description={t("delete.descriptionFinal")}
        error={error}
        confirmLabel={t("delete.confirmFinal")}
        pendingLabel={t("delete.deleting")}
        pending={pending}
        onCancel={close}
        onConfirm={run}
      />
    </>
  );
}
