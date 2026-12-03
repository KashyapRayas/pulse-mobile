/** A drag further than this share of a pane's height closes it. */
export const PANE_CLOSE_AT = 0.28;
/** A flick faster than this (px/s) closes it, however short the drag. */
export const PANE_FLICK = 900;

/**
 * Whether a downward drag lets go of an app pane: past 28 % of its height, or a flick. The same rule the coach's sheet
 * used (docs/features/chat-experience.md), now shared by every pane. A pane that has not measured itself yet (height 0)
 * can only be closed by a flick.
 */
export function shouldClosePane(translationY: number, velocityY: number, height: number): boolean {
  "worklet";
  return velocityY > PANE_FLICK || (height > 0 && translationY > height * PANE_CLOSE_AT);
}

/**
 * Whether the scrim is left out of the screen reader's order. A pane with its own way out (the close circle, or a footer
 * with its actions) would otherwise open on a bare "Close" and read it twice; one with neither (the calendar) keeps the
 * scrim as its only exit, so TalkBack must be able to reach it.
 */
export function paneScrimHidden(closeButton: boolean, hasFooter: boolean): boolean {
  return closeButton || hasFooter;
}
