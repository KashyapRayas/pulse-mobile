# Audit follow-ups

The items PR #13 left from `docs/design/audit-2026-12-05-emil-skills.md`.

## What the owner sees
- Stepping the day on Recovery, Strain and Sleep keeps the page in place, dimmed, until the new day lands (no skeleton, no scroll reset). Only the first load shows the skeleton.
- Activity detail header: the name and the time range shrink to fit before they cut.
- Home: "Add activity" may wrap to two lines beside "Start activity" in long languages.
- Sleep timeline: lane names (Russian "Бодрствование") get a wider label column.

## Files
`src/screens/useScreen.ts` (`useHeldScreen`), the three day screens, `DetailShell` (`dimmed`), `DetailHeader`, `home/parts.tsx`, `charts/Hypnogram.tsx`.

## Data and scoring
None.

## Still out
Two-step sample-data confirm (copy in 8 locales), dragging a sheet by its body (needs RNGH ScrollView gating), measured Y-axis width, Home's own day change.
