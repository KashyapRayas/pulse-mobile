# Workout flow in Pulse's design system

Status: planned, 2026-12-01. Branch `feat/workout-design`.

## The request

After **Start activity** the screens stop looking like the rest of Pulse. The pre-start screen paints its own
blue gradient, its own bottom sheet and its own pills, and the live screen sits on a flat background with hand-rolled
tabs, cards without the kit's lit edge and strain-blue buttons. The recorded activity page and the log form are already
built from the kit; the two screens between them are not.

## What the owner will see

| Screen | Before | After |
|---|---|---|
| Start `/workout/start` | A strain-blue gradient over the whole screen, a WHOOP-style blue disc with the bpm, a bottom sheet with 12 px corners and no lit edge, a blue pill button, a hand-rolled search field | The page ground, the detail header (Back, the sport, the caret), the kit's live heart-rate hero (a beating heart, the bpm at the giant step, the Live pill, the last two minutes), one card for the Strain Target with the shared Switch, and the kit's primary button pinned at the foot as on every task page |
| Sport picker | Custom search box, 56 px flat rows in caps-ish labels | The shared search field, `TaskSection` group labels ("Most recent", "All A-Z"), the kit's row titles, a check on the current sport |
| Live `/workout/live` | Flat background, a 64 px header, underline tabs with a full-width rule, cards without the top light, `bg-strain` pills at the foot and a hand-built stats row | The page ground and the header frame (minimise, the sport and elapsed time, the menu) with the tabs in the header, kit cards for heart rate, stats and zones, and a pinned foot of two kit buttons: Pause (secondary) and Finish (primary) |
| Live bar over the tab bar | A strain-blue bar | The card material with the live dot in the heart red, so recording reads as state, not as data |
| Recorded `/workout/[id]`, log `/workout/log` | Already `DetailShell` / `TaskPage` | Unchanged apart from the shared caption role for its small labels |

Colour keeps one meaning: strain blue stays on the strain value, the dial and the zones; buttons and chrome go back to
white, grey and the card material. The one living moment stays the heart beating in the hero.

```mermaid
flowchart LR
  Home["Home · Start activity"] --> Start
  Start["Start<br/>TaskPage · live HR hero · card · Button"]
  Start -->|caret| Picker["Picker<br/>search · TaskSection · rows"]
  Picker --> Start
  Start -->|Start activity| Live["Live<br/>ScreenScroll · HeaderFrame · Card · Button"]
  Live --> Recorded["Recorded /workout/[id]<br/>DetailShell (unchanged)"]
```

## Files

- `src/screens/workout/StartActivityScreen.tsx`: rebuilt on `TaskPage` (ground, detail header, pinned footer) with
  `Button`, `Card`, `TextField variant="search"`, `TaskSection`, the kit's row titles and a check on the current sport;
  the `LiveHeartRate` pieces
  (`BeatingHeart`, `LivePill`, `LiveTrace`) for the hero; `EmptyState` for a picker with no match.
- `src/screens/workout/LiveActivityScreen.tsx`: `ScreenScroll` + `HeaderFrame` for the header and tabs, `Card` for the
  heart-rate and stats content, `Button` for the foot, `TYPE` roles for the labels; the strain dial and the zone rows
  stay as they are (data drawn from the kit's geometry and tokens).
- `src/screens/workout/activityKit.tsx`: drop the local `CAPS` role in favour of `TYPE`; keep the glyph map, the zone
  bar and the clock.
- `src/screens/workout/picker.ts` (new): the picker's pure parts (alphabetical list, query match, recent sports), with
  `picker.test.ts` beside it.
- `src/ui/shells/LiveWorkoutBar.tsx`: card material, live dot in the heart red, kit type roles.
- `src/screens/workout/RecordedActivityScreen.tsx`: unchanged; it already uses `DetailShell` and mirrors the imported
  activity page's pieces.
- `src/i18n/locales/en/workouts.json`: a few keys for the picker and the connect rows (other locales fall back to
  English).
- `docs/design/spec.md`: a dated section recording the decision (the flow keeps WHOOP's structure, Pulse's look).

## Not changed

- No scoring or import change: `SCORING_VERSION` and `IMPORT_VERSION` stay. The recorder, Health Connect writes, the
  notification and the native module are untouched.
- The flow keeps its steps, routes and strings (WHOOP's flow, Pulse's names); no new Store surface or settings.
- The strain dial, the zone bar and the heart-rate line keep their data colours and geometry.

## Phone checks

1. Home › Start activity: the screen opens on the app's own background with the ground gradient, a glass X at the top
   left and the sport's name in the header. Nothing is blue except heart-rate and strain data.
2. Tap the caret: the picker uses the same search field as Behaviours and settings; typing filters the list; the
   current sport is ticked; picking one returns to the pre-start screen with the new name.
3. Without the band: the hero shows "--" with the Live pill and a hint; "Find heart-rate sensor" and any remembered
   sensor are ordinary outline buttons; starting is dimmed until a band is live.
4. With the band: the heart beats with the bpm, the last two minutes draw under it, and Start activity is the white
   primary button at the foot.
5. Start: the live screen opens on the same ground, the header shows the sport and the clock, the menu opens
   Discard, and the two tabs keep their content.
6. Pause: Pause turns to Resume and the dial reads Paused; Finish asks first and goes on to the recorded activity.
7. Leave the live screen: the bar over the tab bar is the card material with a red live dot; tapping it returns to the
   live screen.
8. Both themes: light and dark (Settings › App) show the same hierarchy; no screen keeps a blue gradient in light.
