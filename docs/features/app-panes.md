# App panes: popups as panes of the app

Request (2026-12-03): "Make popups in the app as app panes to match how Linear actually does it." Follow-up (same day):
"what's missing is the right view height, gaps and feel of the panes and the button/text hierarchies. Using this MCP,
verify each page in the pulse app against the consistency of components and layouts against components and layouts in
Linear."

## What Linear does (measured from Mobbin, Linear Mobile, 2026 build)

All frames are 393 × 852 pt at 3x (`1179 × 2676` px), so 1 pt = 3 px. `Mobbin`,
[display options](https://mobbin.com/explore/screens/f02d53ae-347f-46d6-9ce4-96063f4edc90),
[project menu](https://mobbin.com/explore/screens/f8a9de1f-ef1c-45e6-8db3-9239bdd5c690),
[settings](https://mobbin.com/explore/screens/dcea67ad-1c09-4964-9ca2-97d04ec16201),
[create issue](https://mobbin.com/explore/screens/be8b3b59-8285-4c7e-835c-b561f683c565),
[inbox filter](https://mobbin.com/explore/screens/2f215b52-9a22-4ee9-b192-88e2de993521).

- **A detached sheet** (display options, filter): a card **8 pt off the left, right and foot**, all four corners
  **32 to 35 pt** (the corner's arc runs ~35 pt), fill `#FAFAFA`, over a **20 % black scrim** (page grey measured at
  198 from a 248 page). It is content-height; the display-options sheet is 68 % of the screen.
- **A tall sheet** (settings, create issue): full width, rounded top corners of the same 32 to 35 pt, starting ~8 pt
  under the status bar; rows or the composer fill the height.
- **Header**: at least 48 pt tall (8 pt above and below its text), a 36 pt close (X) circle 12 pt from the left, the
  title **centred at 17 pt semibold** over its muted line 4 pt below, an optional 36 pt action at the right, then
  **16 pt of air** before the body. The display-options sheet has no header at all: grabber, then content.
  The close is drawn 36 pt and touched 44 pt (`hitSlop` 4). A pane with no close (a confirmation) drops both the close and its
  twin, so its title takes the full width and wraps; a destructive question is never cut short.
- **Grabber**: 36 × 4 pt, 5 pt below the pane's top, 10 pt above the first content.
- **Rows**: **50 pt** tall, 16 pt from the card's edge, label 16 pt regular, value 16 pt regular grey with a small
  chevron. Rows sit in **inset cards 16 pt from the pane's sides**, card corner 12 pt, fill `#F1F1F1`; a 1 pt
  separator in the pane's fill between rows. Cards are **16 pt apart**.
- **Section headers in a pane**: 15 pt medium grey ("Row properties"), a quiet action at the right ("Reset"), then
  chips (36 pt pills, 1 pt border, grey fill when on, 8 pt apart).
- **Menus**: a rounded 16 pt panel anchored 8 pt under its trigger and aligned to it, no dim; rows **44 pt** (40 read too small: the rows touch, and a miss could land on a destructive one), icon
  18 pt, label 16 pt; a separator between groups; destructive red.
- **Buttons in panes** are 48 pt tall with an inset corner (10 pt): the one primary action filled indigo, secondary
  actions flat grey with 16 pt labels, destructive actions red text on grey. Plain text actions ("Continue") are
  16 pt medium, no fill.
- **Content hierarchy in a reading sheet** (create issue): the nav header first, then a 24 pt semibold title, 17 pt
  body, property chips below.

## What Pulse did before

Every popup was a full-bleed `<Modal>` over an 85 % black dim: the info card and confirmations centred cards, the coach
sheet floating 12 pt off the edges, the calendar a slab from the top. Corners 16 to 28, titles left-aligned, body
padding 16 to 24, buttons a mix of 44 and 48 pt, pills and outline rings. The app vanished behind the popup, and the
same role had different sizes on different screens.

## What the owner will see

1. **One pane shape.** Popups are detached cards: **8 pt off the screen's sides and foot**, 32 pt corners, the pane
   fill, and a **20 % (light) / 35 % (dark) scrim** so the app behind stays readable. The calendar keeps hanging from
   the top, now with 32 pt lower corners.
2. **A Linear header with room to breathe.** The grabber, then a header of at least 48 pt: the close in a 36 pt circle
   at the left, the title centred at 17 pt semibold over an optional muted line 4 pt below it, an empty twin at the
   right, and 16 pt before the first row or card — the negative space the sheet was missing, above all between "Ask
   about" with its line and the six topics. The calendar has no header: it closes from the scrim or Back.
3. **A reading hierarchy.** The info card moves its title into the content at 20 pt semibold (Linear's create sheet),
   with the icon and status chip above it, body at 16 pt and one grey action in the foot.
4. **One button family in panes.** 48 pt, 10 pt corners, 16 pt labels: the primary is filled indigo, the other
   actions flat grey, destructive actions red text on grey (Cancel, Dismiss, Delete, Disconnect, Enter yourself).
5. **Linear's rows.** Navigation and settings rows are 48 pt and menus 44 pt with 16 pt labels and 18 pt icons; the
   tools sheet's grouped rows are 50 pt in a 12 pt inset card on the pane-row fill, 16 pt gaps. The whole app uses the
   same `MENU_ITEM` row so the "+" menu, the settings dropdowns, the activity and trend menus and the photo menu match.
6. **Motion unchanged.** Spring in, drag down from the header (28 % of the height or a 900 px/s flick), scrim tap and
   Back close; reduced motion fades.

## Page audit

Every screen was checked against the Linear frames for its structural pieces. The shared pieces now carry the
measured values, so a screen inherits them by using the kit:

| Screen family | Pieces compared | Result |
|---|---|---|
| Home, Health hub, Recovery, Sleep, Strain, Stress, Journal, Reports, Goals, Activity, Trends, Metric/Trend, Search, More, Settings, Onboarding: headers | `PageShell`/`TitleHeader` 24 pt bold left at roots, `DetailHeader`/`TaskPage` centred 17 at detail screens, back and info in 36 pt glass circles | Unchanged; matches Linear's root and detail bars |
| The same screens: sections and cards | `SectionShell` (17 pt title over cards), `Card` 10 pt corner, 16 pt inset | Unchanged; matches Linear's card inset and section rhythm |
| The same screens: list rows | `LinkList` now 48 pt, icon 20, chevron 18, hairline after the icon; settings rows 48 pt | Changed to Linear's 48/16/18 row |
| Every menu (Home "+", activity "…", trend metric, settings selects, profile photo) | New shared `MENU_ITEM`/`MENU_ITEM_TEXT`: 44 pt, 16 pt label, 18 pt icon, 12 pt inset; panel corner 16 pt | Previously 48/44 pt rows with 14 pt labels and three different radii |
| Coach, tools and food sheets | `Sheet` on `AppPane`, rows 50 pt in a 12 pt inset card, 48 pt actions | Changed |
| Info card, confirmations, Dismiss journal | `AppPane`: detached 8 pt, 32 pt corners, centred header, 48 pt buttons | Changed |
| Calendar | `AppPane edge="top"`, 32 pt lower corners, light scrim | Changed |
| Chat bubbles, key-stat rows, chart cards, workout tiles | Their own components | Left as they are: they are content, not Linear's list or pane vocabulary; their spacing and type steps already match |

## Flow

```mermaid
flowchart LR
  T[Trigger: i, action, long press, date pill, menu] --> P{Popup}
  P -->|InfoDialog| A[AppPane, detached bottom]
  P -->|ConfirmDialog / DismissDialog| A
  P -->|Sheet: coach, tools, food| A
  P -->|CalendarPanel| B[AppPane, top]
  P -->|MenuPanel| M[Anchored 16 pt panel, 44 pt rows, no dim]
  A --> D[Tap scrim, drag down, Back] --> C[Closed]
  B --> D
```

## Files

| File | Change |
|---|---|
| `src/ui/AppPane.tsx` | The detached pane: 8 pt insets, 32 pt corners, 48 pt header with the close at the left, 16 pt body, 48 pt foot |
| `src/ui/pane.ts` + `pane.test.ts` | The pure drag rule (`shouldClosePane`), tested |
| `src/ui/Menu.tsx` | `MENU_ITEM`/`MENU_ITEM_TEXT`, panel corner 16 pt |
| `src/ui/Button.tsx` | All button labels at 16 pt medium (Linear's control text) |
| `src/ui/shells/InfoDialog.tsx` | Pane header, content title 20 pt, grey action |
| `src/screens/settings/controls.tsx` | `ConfirmDialog` and `ChoiceMenu` on the pane and menu rows |
| `src/screens/journal/DismissDialog.tsx` | Pane; 20 pt checkbox; 48 pt actions |
| `src/screens/coach/Sheet.tsx` + `ToolsSheet.tsx` | Pane frame, grouped rows 50 pt, 48 pt actions |
| `src/screens/home/PlusMenu.tsx`, `activity/ActivityMenu.tsx`, `trends/TrendMetricMenu.tsx`, `settings/ProfileCard.tsx`, `nutrition/FoodPage.tsx` | Shared menu rows and pane buttons |
| `src/ui/shells/LinkList.tsx`, `src/screens/settings/controls.tsx` | 48 pt list and settings rows |
| `src/ui/shells/CalendarPanel.tsx` | Top pane with 32 pt lower corners |
| `global.css`, `src/ui/palette.ts` | `--dim-soft` token |
| `tailwind.config.js`, `src/ui/radius.ts`, `src/ui/cn.ts` | The 32 pt `5xl` pane corner |
| `docs/design/spec.md` | §2.6, §4.8, §5.16 and LN17 record the pane and row values |

## Scoring and data

None. No pipeline, import, `SCORING_VERSION` or `IMPORT_VERSION` change, and no Store change.

## Not in it

- Anchored menus' placement and flip logic (unchanged).
- The native Android date and time pickers.
- Chat bubbles, key-stat rows and workout tiles: their own content components.
- Toasts, the tab bar and the chart tooltip.

## Phone checks

1. Open any info "i". A detached card rises from the foot, 8 pt off the sides and bottom, with 32 pt corners, a
   grabber, an X at the top left, then the icon, chip, a 20 pt title, the copy and one grey button at the foot. The
   screen behind stays readable. Drag the grabber down, tap above it, or press Back to close.
2. Open Settings › Data source › Disconnect. The confirmation is the same card with a centred title and two 48 pt
   buttons (grey Cancel, red-text action); it cannot be dismissed while it is working.
3. Journal, change an answer, X. "Dismiss journal?" is a pane; its 20 pt tick and both buttons work, and the tick
   starts empty again.
4. Coach: "+" (tools sheet), long-press a message, and a food item's edit sheet. All are detached panes; the tools rows
   are 50 pt in one inset card; Copy/Edit and the food actions are 48 pt, squared-off buttons rather than pills.
5. Tap the date pill. The calendar still drops from the top, now with 32 pt lower corners over the light scrim.
6. Open the "+" menu, a settings dropdown, the activity "…" menu and the profile photo menu: 44 pt rows with 16 pt
   labels, 18 pt icons, 16 pt panel corners, no dim, anchored as before.
7. Check a list page (More, Search, Health Monitor readings) and Settings: rows are 48 pt and line up across screens.
8. Remove animations in Android accessibility settings: panes fade instead of sliding; a drag still follows the
   finger.
