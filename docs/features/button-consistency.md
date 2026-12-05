# Button consistency

The kit's `Button` (`src/ui/Button.tsx`) is the one button type: a variant (`default`, `outline`, `secondary`,
`ghost`, `outline-pill`), a size (`touch`, `icon-touch`) and a text style. A sweep of every action button in the app
found the ones that had drifted from it. This change brings them back and fixes one variant that did not match its own
name and the design spec.

## What the owner will see

- **Settings › Profile › Delete everything** is the kit's destructive outline (a grey outline box with red text), the
  same button as **Disconnect** (`Settings › Data source`), **Forget band** (`Settings › Live heart rate`) and every
  delete confirmation. It was a one-off red outlined pill.
- **`outline-pill` is a pill.** The variant is named a pill and the spec draws it `rounded-full`, but it rendered with
  the size's 12 px radius. It now renders as a pill: **Reset goals**, **Reset plan**, **Restore default** (Customize
  Home) and **Cancel** (the dev task page).
- **Edit dashboard's Save** is the primary filled button, as **Customize Home's Save** already is, instead of an
  outlined pill.
- **Onboarding** (Connect Health Connect / Explore with sample data / Not now) and **Coach › Chats › New chat** keep
  their look but are now the kit's `Button` (`outline` / `secondary` / `ghost`, 48 px) instead of a second copy of the
  same classes. No visual change is expected on these; they now follow future Button changes.
- `Button` gains a `busy` state: a pending action is dimmed, unpressable and spoken as busy. Onboarding's Connect uses
  it.

## What stays as it is

These are deliberate surface styles, not drift; normalising them would change the design, not just the code:

- WHOOP-style workout actions: Start activity (`bg-strain`, 56 px), Pause/Finish (`h-13` pills), the live workout bar.
- Coach chat actions (the send circle, the small primary/secondary chat pills).
- `CARD_BUTTON` at a card's foot (48 px secondary) — it is the shared token in `src/ui/Card.tsx`, and the card-foot
  links keep `role="link"` because they navigate.
- The icon-button idiom (`size-11 items-center justify-center rounded-full`, some with a pressed fill) matches
  `Button ghost size="icon-touch"`; `Button` has no pressed-fill prop yet.
- Quiet "Show earlier" pills, the Customize Home trigger, chips, segments, rows, tiles and date cells.
- No new sizes or a destructive variant. The spec says destructive actions use `outline` with
  `text-recovery-red-text`; a filled destructive variant stays out.

## Files

- `src/ui/Button.tsx` — `outline-pill` gets `rounded-full`; `busy` prop.
- `src/screens/settings/DeleteEverything.tsx` — `Button variant="outline"` with red text.
- `src/screens/onboarding/buttons.tsx` — the three buttons are `Button` variants at 48 px.
- `src/screens/coach/ChatsScreen.tsx` — New chat is `Button variant="secondary"` at 48 px.
- `src/screens/home/EditDashboard.tsx` — Save is the default (primary) button.
- `docs/features/button-consistency.md` — this plan.

No data, pipeline, scoring or import change: `SCORING_VERSION` and `IMPORT_VERSION` stay.

## How a button is chosen

```mermaid
flowchart TD
  A[Action] --> B{Navigates?}
  B -->|yes, a card or row| C[Press with role=link, or the card/row itself]
  B -->|no| D{Primary action for the view?}
  D -->|yes| E[Button default]
  D -->|no| F{Destructive?}
  F -->|yes| G[Button outline + red text]
  F -->|no| H{Second action in a task footer or card foot?}
  H -->|yes| I[Button outline-pill or secondary]
  H -->|no| J[Button secondary / ghost]
  J --> K{Icon only?}
  K -->|yes| L[Button ghost size=icon-touch]
```

## Tests

`Button` is a React Native component; the Node test suite has no renderer for it (no local e2e, no device automation),
so the checks are the typecheck, lint, the suite, the Android bundle and the owner's phone pass. Nothing here changes
scoring or stored data, so no golden-value test applies.

## Phone checks

See the test notes; in short: the Delete everything button on Profile, Reset on Goals, Restore default on Customize
Home, Save on Edit dashboard, and a pass over onboarding and Coach › Chats.
