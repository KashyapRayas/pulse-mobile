// The floating sheet the coach, its tools and a food item open (docs/features/chat-experience.md): a Linear sheet's
// content in the shared app pane (docs/features/app-panes.md) — a grabber, a left-aligned title over a muted line, a
// close circle, then the content (grouped rows). A drag down, a tap on the scrim or Back closes it.
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react-native";
import { cn } from "@/ui/cn";
import { AppPane } from "@/ui/AppPane";
import { Icon } from "@/ui/Icon";
import { Press } from "@/ui/Press";
import { Text } from "@/ui/Text";

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** After the exit has played and the sheet is gone: the moment to focus a field under it. */
  onClosed?: () => void;
  children: ReactNode;
};

export function Sheet({ open, onClose, onClosed, title, subtitle, children }: SheetProps) {
  return (
    <AppPane open={open} onClose={onClose} onClosed={onClosed} title={title} subtitle={subtitle} haptic>
      {children}
    </AppPane>
  );
}

/** A pill for a sheet's foot: secondary, or the one primary action; 48 px, Linear's inset-button radius. */
export function SheetButton({ label, onPress, primary, icon, disabled }: { label: string; onPress: () => void; primary?: boolean; icon?: LucideIcon; disabled?: boolean }) {
  return (
    <Press
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      activeScale={0.97}
      className={cn("h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl", primary ? "bg-primary" : "bg-secondary", disabled && "opacity-40")}
    >
      {icon && <Icon icon={icon} size={18} tone={primary ? "primary-foreground" : "foreground"} strokeWidth={2} />}
      <Text className={cn("text-body font-semibold", primary ? "text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Press>
  );
}
