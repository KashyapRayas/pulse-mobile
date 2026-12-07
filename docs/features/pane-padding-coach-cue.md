# Pane padding and the coach bar's cue

Skills that shaped it: `ux-design` (affordance and signifier: a bar that asks must look like it asks; breathing room
inside grouped content), `emil-design-eng` (the send arrow as the chat's own control, no new motion).

## What the owner sees
- Every card (`SectionShell` card and linked card) and every heart-rate zone row has more room at the foot: 24 px
  below the content in cards (was 16), 16 px in zone rows (was 12). Top and sides are unchanged.
- The coach bar at the foot of a workout, sleep or nap screen says what it is. A small "Ask Coach" label sits above
  the analysis line, and the trailing chevron becomes the chat's send arrow in a circle. Before, it was a statement
  with an up chevron, though tapping it sends a question.

## Files
`src/ui/shells/SectionShell.tsx`, `src/ui/charts/ZoneBars.tsx`, `src/screens/coach/ActivityCoach.tsx`, and one new key
`coach:activity.label` in all eight locales.

## Data effects
None: no `SCORING_VERSION` or `IMPORT_VERSION` change.

## Stays out
Page-level spacing, sheets (`AppPane`) and the modal panes' own padding.

## Phone checks
See the test notes shared with the APK.

## Round 2 (from the phone)
- The coach bar is one row again: glyph, the analysis (two lines), and an "Ask" pill with the chevron it asks
  with. The caption line went; an empty glance count as none, so the bar never shows a label over a blank line.
- The bar floats over the page, so Activity, Sleep and Nap now keep its height clear at the foot (`useCoachBarPad` →
  `DetailShell.bottomPad`). Before, the last zone rows ran under it.
- Panes (`AppPane`) keep 24 px below their last line instead of 16.

## Round 3 (from the phone)
- The bar no longer says "Analyzing…". It always says what it asks: "Ask Coach about this activity" (workout) or
  "…about this sleep" (sleep, nap), with the chevron up. An analysis replaces that line only if one arrives; a slow or
  failed request leaves the ask line standing, so nothing spins or pulses on a screen the owner is reading.
- The "Ask" pill went: the sentence already names the action, so the end is the bare chevron again.

## Round 4 (from the phone)
- The bar keeps what it made. A summary, the chat it became, and the chat's answer are stored per activity
  (`pulse.coach.activityNotes`): reopening a workout, night or nap shows the same words and asks the provider nothing;
  the summary request runs only when the activity has no note yet.
- A bar that has a chat opens it (`/coach?c=…`) instead of seeding a second question, so tapping twice never generates
  a second answer. Each answer in that chat replaces the note's text.
- Deleting a chat drops the bar's link to it (the note keeps its text); Delete everything clears the notes with the
  coach's other state, and the key joins the reset list in `src/state/resetKeys.ts`.
