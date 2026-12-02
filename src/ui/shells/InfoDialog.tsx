import type { ReactNode } from "react";
import { View } from "react-native";
import type { ChipTone } from "@/lib/bands";
import { AppPane } from "../AppPane";
import { Button } from "../Button";
import { StatusChip } from "../metrics/primitives";
import { P } from "../Prose";
import { push } from "../navigate";

export type InfoContent = {
  title: string;
  /** A string, or nodes (use <Text> for each paragraph). */
  body: ReactNode;
  /** A 28 px icon above the title. */
  icon?: ReactNode;
  /** Status chip beside the title ("Within 24 - 28"). */
  chip?: { tone: ChipTone; text: string };
  /** One outline action, e.g. "Open trend view". */
  action?: { label: string; href: string };
};

/**
 * Every explanation, as an app pane (spec §4.8, docs/features/app-panes.md): the info card's content in the shared bottom
 * pane, over the light scrim, so the screen behind stays readable. A native <Modal> under it, so the OS back gesture
 * closes it and focus returns to the opener on its own.
 */
export function InfoDialog({ open, onClose, title, body, icon, chip, action }: InfoContent & { open: boolean; onClose: () => void }) {
  return (
    <AppPane
      open={open}
      onClose={onClose}
      title={title}
      icon={icon}
      aside={chip && <StatusChip tone={chip.tone}>{chip.text}</StatusChip>}
      footer={
        action && (
          <Button
            variant="outline-pill"
            className="h-12 w-full"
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
      <View className="gap-4">{typeof body === "string" ? <P>{body}</P> : body}</View>
    </AppPane>
  );
}
