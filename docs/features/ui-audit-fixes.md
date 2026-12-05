# UI audit fixes

Source: `docs/design/audit-2026-12-05-emil-skills.md` (the "fix first" list). Static analysis only, so the phone checks below carry the verification.

## What the owner sees

- Failed sync reads "Sync failed" in red in the header; a failed pull-to-refresh shows an error toast.
- Errors toast for 8 s, queue up to 3, tap to dismiss.
- Reduced motion: no travel or scaling anywhere; opacity only.
- Recovery, Strain and Sleep have day arrows again.
- Sheets can be caught mid-spring; the calendar pulls up to close; no overshoot.
- Fields, status chips and the selected segment are visible in grayscale; large system text is capped at 1.5x.
- Long numbers and translated labels stop clipping on narrow phones.

## Files

`src/ui` (Menu, Button, Press, Segmented, Toast, Text, AppPane, shells/*), `src/screens/{coach,journal,more,settings,home,chart,trends,recovery,strain,sleep}`, `src/lib/bands.ts`.

## Data and scoring

None. No `SCORING_VERSION` or `IMPORT_VERSION` change.

## Out of scope

Two-step sample-data confirm (needs copy in 8 locales), hold-previous-day on day change (`useScreen`), body drag on sheets, per-chart axis measurement.
