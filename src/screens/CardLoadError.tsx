import { CircleAlert } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { EmptyState } from "@/ui/shells/EmptyState";

/**
 * A card whose own read failed (after useScreen's one retry): the words and a retry in the card's place, so a page that
 * otherwise loaded does not show a skeleton that never resolves. Whole screens use ScreenError instead.
 */
export function CardLoadError({ retry }: { retry: () => void }) {
  const { t } = useTranslation("health");
  return (
    <View accessibilityRole="alert">
      <EmptyState className="py-4" icon={CircleAlert} body={t("error.load")} action={{ label: t("actions.tryAgain", { ns: "common" }), onClick: retry }} />
    </View>
  );
}
