# UX skill audit, 2026-12-26

Scope: the UI kit (`src/ui/**`), charts and metrics, the read screens (Home, Recovery, Strain, Sleep, Health, Trends, Metric, Activities, More, Search, Journal) and the input flows (onboarding, Connect, profile, log, check-in, behaviours, Coach, workouts). Base: `origin/main` at `1ab1e30`, branch `fix/ux-audit`.

Method: the `ux-design` skill from `~/Desktop/UX` (constraint hierarchy, five passes, severity gate), with `emil-design-eng` for interaction craft. Four read-only worker audits (kit, charts and metrics, read screens, input flows), then every finding was re-checked against the code before it was kept. **Static, code-level audit: no device and no screenshots.** Anything that needs a phone is under "Verify on a device".

Each fix is its own commit; `git log fix/ux-audit` lists them.

## Fixed

| Commit | Finding | What the person saw |
|---|---|---|
| `a0c1de5` | Text colours below 4.5 : 1 in the light theme: recovery green 3.39, recovery yellow 2.18, sleep 3.93, destructive 3.91 | Calendar numerals, sleep times and error messages that were hard to read. New `-text` tokens (`--recovery-yellow-text`, `--sleep-text`; green reuses `optimal-text`); raw fills stay for fills |
| `ddb6220` | Activities "Last N days" counted every activity, not only workouts | A summary that disagreed with the list under it (`src/screens/activity/summary.ts`) |
| `fa37963` | A behaviour name with no ASCII letter ("Café", "ヨガ", "кофе") could not be added: its key was empty | The Add button did nothing. `tagKey` now gives non-ASCII names a stable `u_` key; ASCII names keep theirs |
| `6915ad3` | Chart labels and muted columns: label colours too faint, muted `ColumnChart` columns at 1.5 : 1 against the card, a strain chip on a fill with no on-colour | Axis labels, hypnogram times and zone strips hard to read; the muted bars nearly invisible. Muted columns are foreground at 0.4 (2.5 : 1 light, 3.65 : 1 dark), pinned by `contrast.test.ts` |
| `b53eea2` | Live-workout bar's accessible name said "recording" while the text said "paused"; the "Saved" page spoke nothing; the avatar (35 dp) and segmented control (40 dp) were under 44 dp; a selectable day with no score was the same 40 % grey as a day you cannot open | A screen-reader user was told a paused workout was recording and never heard the save; small targets; days you may want to open looked disabled |
| `f7f9cb3` | More, a nap, a behaviour's impact page and the Strain and HRV cards read only `data`: a failed read left a skeleton for good. Metric detail showed a running total with no "so far" | No way to retry (More is also the road to Settings and Export); "2,310 steps" at 10:00 read as a low day |
| `f48ec42` | Profile height and max HR: text that is not a number, or the "172,5" a decimal pad types in seven locales, showed zod's English "Invalid input: expected number, received NaN" | A comma in the height field could not be saved, and the message was English in every locale |
| `e19e2e5` | The Coach's error card offered Retry for a dead key and a missing profile | Retry can never succeed for those; the card now goes to Coach settings or Profile |
| `f8f9015` | Coach "About you" notes saved on blur only; Android Back hides the keyboard without a blur | Notes typed and left with Back were lost silently |
| this batch | Hard-coded English in `KeyStatRow` ("Your range", "30-day avg"), `StressChart` (spoken summary), `Hypnogram`, `HeartRateScreen` and journal impact (" to "), the `ZoneBars` skeleton ("Zone 5"…) | English in the other seven locales. New keys `ui:keyStat.yourRange`, `keyStat.avg30`, `stress.summary`, `stress.summaryNone` in all eight; the range text reuses `common:range` |
| this batch | `SleepHrChart` spoke "low Infinity, average null, high -Infinity" when no reading fell inside the night | New `ui:hrChart.nightSummaryNone` |
| this batch | `TickScale` (a read-only gauge) had `accessibilityRole="adjustable"` | TalkBack offered swipe-to-change on a value nothing can change; now `progressbar` |
| this batch | `ShellData` cleared the sync pill, streak and calendar time zone on any failed read | One failed read switched the shell's status off until the next write; only `profile_missing` clears it now |
| this batch | The Connect screen after a refusal offered only Connect | After repeated refusals Android stops showing the permission sheet, so Connect does nothing; it now also offers Open Health Connect (existing key) |

## Struck after checking

- Skeleton ghost labels at `text-muted-foreground/60`: decorative and hidden from accessibility.
- The 40 px header action capsule: deliberate Linear parity (spec).
- Overlays and Android Back: `Modal` already handles `onRequestClose`.

## Deferred, with the reason

- **Back and discard guards** for Behaviours, Log activity, profile and the food review: leaving with unsaved edits loses them. Needs a shared `useDiscardGuard` hook and a confirmation sentence in eight locales.
- **Calorie balance chart** has no per-day values for a screen reader (needs a new key and a design for the spoken form).
- **Chart values reachable only by scrub**: a person who cannot drag cannot read a day's value. Same family as above.
- **Weekly-metric provisional comparison** in `trendView.ts`: check spec R29 before changing what "provisional" compares.
- **Stage REM and deep label contrast** stays at 4.2 and 4.1 : 1; the stage colours are the brand's and changing them is a design decision.

## Verify on a device

These came out of reading code, not of seeing a screen:

- Chart label clipping in the longer locales (de, ru, pl) and at 1.5× font scale.
- Activities day-header truncation, and the Trend View headline squeezing at large font.
- Whether `toast` announces itself to TalkBack, and whether `role="alert"` views are silent on the supported Android versions.
- The Health Connect repeated-denial lock-out: that the new Open Health Connect button lands on the right page.
- The `DoneScreen` announcement with TalkBack on (it should be spoken once, then the page closes after 4 s).
- The hit slop on the Home avatar and the segmented controls (a 44 dp target without overlapping a neighbour).
