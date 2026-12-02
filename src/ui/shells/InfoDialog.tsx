import { View } from "react-native";
import type { ReactNode } from "react";
import type { ChipTone } from "@/lib/bands";
import { AppPane } from "../AppPane";
import { Button } from "../Button";
import { StatusChip } from "../metrics/primitives";
import { P } from "../Prose";
import { Text } from "../Text";
import { push } from "../navigate";

export type InfoContent = {
  title: string;
  /** A string, or nodes (use <Text> for each paragraph). */
  body: ReactNode;
  /** A 28 px icon above the title. */
  icon?: ReactNode;
  /** Status chip above the title ("Within 24 - 28"). */
  chip?: { tone: ChipTone; text: string };
  /** One action, e.g. "Open trend view". */
  action?: { label: string; href: string };
};

/**
 * Every explanation, as an app pane (spec §4.8, docs/features/app-panes.md): Linear's shape for a reading sheet — the
 * close in the pane's header, then an icon, the status chip, the title at 20 px semibold and the copy at 16, with one
 * grey action in the foot. Over the light scrim, so the screen behind stays readable.
 */
export function InfoDialog({ open, onClose, title, body, icon, chip, action }: InfoContent & { open: boolean; onClose: () => void }) {
  return (
    <AppPane
      open={open}
      onClose={onClose}
      bodyClassName="px-4 pt-3"
      footer={
        action && (
          <Button
            variant="secondary"
            className="h-12 w-full"
            textClassName="text-body font-medium"
            onPress={() => {
              onClose();
              push(action.href);
            }}
          >
            {action.label}
          </Button>
        )
      }
    >
      {!!icon && <View className="mb-3">{icon}</View>}
      {!!chip && (
        <View className="mb-2 flex-row">
          <StatusChip tone={chip.tone}>{chip.text}</StatusChip>
        </View>
      )}
      <Text accessibilityRole="header" className="mb-3 text-value font-semibold text-popover-foreground">
        {title}
      </Text>
      <View className="gap-4">{typeof body === "string" ? <P>{body}</P> : body}</View>
    </AppPane>
  );
}
