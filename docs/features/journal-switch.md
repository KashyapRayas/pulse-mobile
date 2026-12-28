# Journal switch

A switch in Settings › App that takes the journal out of the app's main workflow for someone who does not use it. On by
default, so nothing changes for anyone who journals. The data is never touched: the switch hides the workflow, and
turning it back on restores everything where it was.

## What the owner will see

**Settings › App** gets a Journal card with one switch, "Show Journal", and a line saying what it does and that entries
stay on the phone.

**With it off:**

- The bottom bar is Home, Health and More (three tabs; the Journal tab is gone).
- The + menu's "Complete journal" row becomes **Log**. It opens a page of rows for water, food, weight, SpO₂, mood,
  symptoms, period and ovulation, each with the day's figure, each opening the log sheet it always has. The Journal tab
  was the only way to reach those sheets (plus symptoms from the Illness page and food from Nutrition), so removing the
  tab would have orphaned them. The page is two taps from Home and uses the existing "Log" word in every locale.
- Home's "My Journal" card is gone. Its row in Customize home is hidden, and the saved layout is left alone, so turning
  the journal back on puts the card where it was.
- Search no longer lists the Journal page or the Check in action.
- The daily check-in reminder is cancelled and its rows in Settings › Notifications are hidden. The choice is kept, and
  the reminder comes back with the journal.
- The Check in buttons go: on the Illness page, and in the empty state of a behaviour-impact list. Metric detail's
  empty state for a nutrition metric opens Log instead of Journal.
- A link to `/journal` or `/checkin` (an old notification, a shortcut) lands on Home.

**Stays, on purpose** (this is "hide the workflow, keep the data"):

- Every entry and behaviour, on the phone and in the exports.
- The behaviour insights on Recovery, the Journal insights page, the report's journal effects, and More › Behaviours.
  They are read-only views of data that exists; they never ask the person to check in.
- The scoring pipeline: journal impact is computed as before, so nothing is rescored (`SCORING_VERSION` and
  `IMPORT_VERSION` are untouched).

**Delete everything** puts the switch back on, as on a fresh install.

## Why this shape

```mermaid
flowchart LR
  S[Settings › App: Show Journal] -->|writes pulse.journal.hidden| A[(AsyncStorage)]
  S -->|patch journal| ST[app state]
  A -->|read at boot| ST
  ST --> T[Tab bar: 3 or 4 tabs]
  ST --> H[Home card, Customize row]
  ST --> P[+ menu: Complete journal or Log]
  ST --> Q[Search, Illness, empty states]
  A -->|read by| B[applyCheckIn: schedule or cancel the reminder]
  S -->|re-applies| B
```

- **A device preference in AsyncStorage**, like the theme and the notification settings, not a profile field: it is not
  health data, the background runtime reads it without opening SQLite, and `Store` and `Profile` stay unchanged.
- **The key is `pulse.journal.hidden`** ("1" when hidden), so a fresh install and a reset both read "shown" with no
  stored value. It is in `RESET_KEYS`.
- **The custom tab bar filters its own list**, so Expo Router's `href: null` is not needed. The route files stay, and the
  two workflow routes redirect to Home when the switch is off.
- **The Log page is a new route** (`/log-menu?d=`), because `/log` is the form and falls back to water without a kind.

## Files

| Change | Files |
|---|---|
| Switch, key, filter helper | `src/lib/journalSwitch.ts` and its test (new) |
| State and reset | `src/state/app.ts` (`journal`, `setJournal`, `useJournalOn`, boot read, reset patch), `src/state/resetKeys.ts` |
| Reminder | `src/background/startup.ts` (`applyCheckIn` reads the switch) |
| Tab bar | `src/ui/shells/TabBar.tsx` |
| Workflow routes | `app/(tabs)/journal.tsx`, `app/checkin.tsx` redirect when off |
| Home | `src/screens/home/HomeScreen.tsx` (card and prefetch), `CustomizeHome.tsx` |
| + menu and Log page | `src/screens/home/PlusMenu.tsx`, `app/log-menu.tsx`, `src/screens/log/LogMenu.tsx` (new), `src/screens/journal/tiles.ts` (new: what a tile says and where it goes, shared by `LogTiles.tsx` and the page), `kindsFor` in `src/queries/log.ts` |
| Search, buttons, empty states | `src/screens/search/SearchScreen.tsx`, `src/screens/health/IllnessScreen.tsx`, `src/ui/metrics/DriverList.tsx`, `src/screens/metric/MetricScreen.tsx` |
| Settings | `src/screens/settings/AppSettings.tsx`, `NotificationsSection.tsx` |
| Copy | `settings:app.journal*` and `journalSaveFailed` in all eight locales; the Log word reuses `journal:page.log`. Where a sentence sent the person to the Journal, it has a journal-off variant (`trends:metricScreen.noneLoggedLog`, `ui:driver.emptyImpactOff`) or is worded to hold either way (`health:hs.leanNeeds`) |
| Docs | this file, `docs/design/spec.md` (tab bar), `docs/learning.md` |

## Design notes

Skills that shaped it: `ux-design` (the five questions, state coverage, thumb reach, target size, "do not redesign what
works"). No new motion: the bar's lens glide already handles a changing tab count, and the rows use the kit's `Press`.

- **Reversible, so no confirmation.** The switch has no consequence to name: nothing is deleted, and it flips back. If the choice cannot be kept on the phone, the switch goes back as it was and a toast says so.
- **The hint says the one thing a person worries about**: "Your entries stay on this phone."
- **Log rows** are 48 dp tall with the label left and the day's figure right (muted), as the kit's menu rows; each row's
  accessible name is the tile's (`journal:tiles.aria`), so a screen reader hears "Water, 1,200 ml, log water".
- **States of the Log page**: loading (a placeholder the height of the list, as the log form), error (the read's retry,
  `CardLoadError`), default. It has no empty state: the kinds always exist.
- **Nothing dangles**: a setting whose feature is hidden (the reminder rows) is hidden with it, and a button whose target
  redirects (Check in) is removed.

## What stays out

- Asking at onboarding whether to use the journal. The switch is a Settings choice; a first-run question is a separate
  decision.
- Hiding the behaviour insights, More › Behaviours or the report's journal effects (the owner chose "hide the workflow,
  keep the data").
- Moving the log tiles anywhere other than the + menu's Log page.

## Phone checks

1. Settings › App: the Journal card shows "Show Journal", on.
2. Turn it off: the bar shows three tabs, the Journal tab is gone, and Home has no My Journal card.
3. Home's + menu shows Start, Add and **Log**. Log opens a list of eight kinds with today's figures. Tap Water: the water
   sheet opens; add a drink; back on the list the figure moved.
4. Search for "journal" and "check in": neither is offered. Customize home: no Journal row.
5. Settings › Notifications: no check-in reminder rows.
6. Turn it on: the tab, the card (in its old place) and the reminder rows are back, and the earlier entries are there.
7. Delete everything is not to be tried on the real install.
