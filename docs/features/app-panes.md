# App panes: popups as panes of the app

Request (2026-12-03): "Make popups in the app as app panes to match how linear actually does it."

## What Linear does

Linear's phone app (Mobbin, 2026 build; `docs/design/linear-mobile.md`) does not put popups on a blacked-out screen.
Its popups are **panes of the app**:

- **Display options** ([screen](https://mobbin.com/explore/screens/f02d53ae-347f-46d6-9ce4-96063f4edc90)): a full-width
  sheet flush to the bottom edge, rounded top corners, a grabber, inset grouped rows. The app stays lit and visible
  above it; there is no black dim.
- **Inbox menu** ([screen](https://mobbin.com/explore/screens/f688fc71-2060-49c2-be67-bc6ab5e53bee)) and **project menu**
  ([screen](https://mobbin.com/explore/screens/f8a9de1f-ef1c-45e6-8db3-9239bdd5c690)): a rounded panel anchored to its
  trigger, grouped rows with hairlines, destructive rows red, no dim.
- The app itself is a full-screen pane (an issue is a pushed pane with a back circle). Nothing takes the app away to
  show a card.

## What Pulse does today

Every popup is a native `<Modal>` over an 85 % black dim (dark theme: 80 %): the info card (`InfoDialog`), the
confirmation (`ConfirmDialog`), "Dismiss journal?" (`DismissDialog`), the coach's floating sheet (`Sheet`, also the
tools sheet and the food sheet) and the calendar (`CalendarPanel`). The app all but disappears behind them, and the
coach sheet floats 12 px off the edges: that is the pulse PWA's presentation, not Linear's.

## What the owner will see

1. **One pane shape.** Every popup is a pane of the app: full width, flush to its edge (bottom for dialogs and sheets,
   top for the calendar), Linear's 16 px corner, the popover fill with its hairline, and a **light scrim** (20 % light,
   35 % dark) so the screen behind stays readable instead of going black.
2. **A grabber and a header.** Bottom panes carry a 36 × 4 grabber, then a 17 px semibold title with an optional muted
   line and a 36 px close circle on the right. A drag down, a tap on the scrim or Back closes one; the pane springs up
   in about a quarter second and follows the finger, with the same rubber band and thresholds the coach sheet had.
3. **Info dialogs** open as a bottom reading pane: icon, optional status chip, title, the prose, and the outline action
   in the pane's foot. Long copy scrolls inside a pane of at most 85 % of the screen.
4. **Confirmations and "Dismiss journal?"** open in the same pane, with their buttons in the foot: full-width, stacked,
   unchanged order. While a confirmation is working it cannot be dismissed, as today.
5. **The coach sheet, the tools sheet and the food sheet** keep their content and buttons; only the frame changes: the
   pane is flush with the bottom edge instead of floating 12 px off it, and the dim becomes the light scrim.
6. **The calendar** keeps dropping from the top, now as a top pane: full width, 16 px bottom corners, the same light
   scrim, no black-out.
7. **Dropdown menus keep their presentation** (anchored panels, no dim): they already are app panes. Nothing about
   placement or content changes.
8. **Reduced motion:** panes fade instead of springing; drag still follows the finger.

## Rules

- One component, `AppPane` (`src/ui/AppPane.tsx`), does the frame for every popup: scrim, spring, drag, Back, grabber,
  header, foot, safe area and reduction. Popups keep their own content and their own close rules.
- A pane is a **native `<Modal>`, transparent**, so the OS back gesture still closes it and focus still returns to the
  opener; only the material and the presentation change.
- The scrim is a token (`dim-soft`), not a literal: 20 % light, 35 % dark.
- The pane's corner is 16 (`rounded-4xl`), not 28: Linear's floating radius (`LN4`).
- Menus stay `MenuPanel`. The native date and time pickers stay native.

## Flow

```mermaid
flowchart LR
  T[Trigger: i, action, long press, date pill] --> P{Popup}
  P -->|InfoDialog| A[AppPane, bottom]
  P -->|ConfirmDialog / DismissDialog| A
  P -->|Sheet: coach, tools, food| A
  P -->|CalendarPanel| B[AppPane, top]
  P -->|MenuPanel| M[Anchored panel, no dim]
  A --> D[Tap scrim, drag down, Back] --> C[Closed]
  B --> D
```

## Files

| File | Change |
|---|---|
| `src/ui/AppPane.tsx` | New. The pane frame: `<Modal>`, scrim, spring, drag, grabber, header, foot, insets |
| `src/ui/pane.ts` + `pane.test.ts` | New. The pure drag rule (`shouldClosePane`), tested |
| `src/ui/shells/InfoDialog.tsx` | Compose `AppPane` instead of its own modal card |
| `src/screens/settings/controls.tsx` | `ConfirmDialog` composes `AppPane` |
| `src/screens/journal/DismissDialog.tsx` | Compose `AppPane` |
| `src/screens/coach/Sheet.tsx` | Frame becomes `AppPane`; API (`title`, `subtitle`, `onClosed`) unchanged, so the coach, the tools sheet and the food sheet follow |
| `src/ui/shells/CalendarPanel.tsx` | Top pane over the light scrim; same month grid and loading |
| `global.css`, `src/ui/palette.ts` | `--dim-soft` token |
| `docs/design/spec.md` | §4.8 and the LN table record the pane presentation |
| `docs/learning.md` | One note on the presentation choice |

## Scoring and data

None. No change to the pipeline, the import, `SCORING_VERSION` or `IMPORT_VERSION`. No Store change.

## Not in it

- Anchored menus' placement, grouping and hairlines (already a pane, no dim).
- The native Android date and time pickers.
- Toasts, the tab bar and the chart tooltip (not popups).
- A cross-fade or scale of the app behind the pane: Linear keeps the app still; so do we.

## Phone checks

1. Open any info "i" (a card header, then a detail header). It rises as a bottom pane; the screen behind stays readable;
   drag the grabber down, tap above it, or press Back to close.
2. Open Settings › Data source › Disconnect. The confirmation is a bottom pane with Cancel under the action; it cannot
   be dismissed while it is working.
3. Open the Journal, make a change, then X. "Dismiss journal?" is a bottom pane; the tick and both buttons work.
4. In the coach, tap "+", long-press one of your messages, then open a food item's edit sheet. All three are bottom
   panes with a grabber, title and close circle; drag down closes them.
5. Tap the date pill. The calendar drops from the top as a pane, rounded at its foot; the scrim is light; a day still
   selects and closes it.
6. Open the "+" menu on Home, a settings dropdown and the activity "…" menu. They open anchored as before, with no dim.
7. Turn on reduced motion (Settings › App › Appearance, or the system setting): panes fade in and out instead of
   springing.
