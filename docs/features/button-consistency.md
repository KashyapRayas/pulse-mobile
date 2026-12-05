# Button consistency

The kit's `Button` (`src/ui/Button.tsx`) is the one button type: a variant (`default`, `outline`, `secondary`,
`ghost`, `outline-pill`), a size (`touch`, `icon-touch`) and a text style. A sweep of every action button in the app
found the ones that had drifted from it. This change brings them back and fixes one variant that did not match its own
name and the design spec.

## What the owner will see

- **Settings › Profile › Delete everything** is the kit's destructive outline (a grey outline box with red text). It
  is the inline destructive type **Forget band** (`Settings › Live heart rate`) and the coach's **Disconnect**
  (`Settings › Coach`, with a custom provider) use. The delete confirmations are a different convention: the red label
  on the secondary fill with a red border (`ConfirmDialog`). It was a one-off red outlined pill.
- **`outline-pill` is a pill.** The variant is named a pill and the spec draws it `rounded-full`, but it rendered with
  the size's 12 px radius. It now renders as a pill: **Reset daily goals**, **Reset weekly plan**, **Restore default**
  (Customize Home) and **Cancel** (the dev task page). On Customize Home the pill sits beside the primary's 12 px
  corners; the owner approved that pair. The spec's `h-12 rounded-full` footer line is for app panes, not task pages.
- **Edit dashboard's Save** is the primary filled button, as **Customize Home's Save** already is, instead of an
  outlined pill.
- **Onboarding** (Connect Health Connect / Explore with sample data / Not now) and **Coach › Chats › New chat** are now
  the kit's `Button` (`outline` / `secondary` / `ghost`, 48 px) instead of a second copy of the same classes. Connect and
  Explore look unchanged; Not now now uses the kit's 0.96 press scale instead of a fade, as the spec asks of every
  button. Buttons with an icon pass node children, so their label keeps its own class rather than the variant's text
  token.
- `Button` gains a `busy` state: a pending action is dimmed, unpressable and announced busy. The Profile photo button
  and Data source's Sync now use it, both already swapping their label while working.

## What stays as it is

These are deliberate surface styles, not drift; normalising them would change the design, not just the code:

- Workout actions are kit buttons by design (`docs/features/workout-design.md`): Start activity is the primary at the
  foot, Pause is secondary and Finish primary; the live workout bar is a 48 px card.
- Coach chat actions (the send circle, the small primary/secondary chat pills).
- `CARD_BUTTON` at a card's foot (48 px secondary) — it is the shared token in `src/ui/Card.tsx`, and the card-foot
  links keep `role="link"` because they navigate.
- The icon-button idiom (`size-11 items-center justify-center rounded-full`, some with a pressed fill) matches
  `Button ghost size="icon-touch"`; `Button` has no pressed-fill prop yet.
- Quiet "Show earlier" pills, the Customize Home trigger, chips, segments, rows, tiles and date cells.
- No new sizes or a filled destructive variant.

## Files

- `src/ui/Button.tsx` — `outline-pill` gets `rounded-full`; `busy` prop.
- `src/screens/settings/DeleteEverything.tsx` — `Button variant="outline"` with red text.
- `src/screens/onboarding/buttons.tsx` — the three buttons are `Button` variants at 48 px.
- `src/screens/coach/ChatsScreen.tsx` — New chat is `Button variant="secondary"` at 48 px.
- `src/screens/home/EditDashboard.tsx` — Save is the default (primary) button.
- `src/screens/settings/ProfileCard.tsx`, `src/screens/settings/DataSource.tsx` — use `busy` for their pending state.
- `src/screens/settings/controls.tsx` — the confirmation comment matches its secondary + red-border destructive button.
- `src/dev/kit.tsx` — the Button demo lists `busy` and the real sizes.

No data, pipeline, scoring or import change: `SCORING_VERSION` and `IMPORT_VERSION` stay.

## How a button is chosen

```mermaid
flowchart TD
  A[Action] --> B{Navigates?}
  B -->|yes, a card or row| C[Press with role=link, or the card/row itself]
  B -->|no| D{Primary action for the view?}
  D -->|yes| E[Button default]
  D -->|no| F{Destructive?}
  F -->|yes| G[Button outline + red text, or the confirmation's red secondary]
  F -->|no| H{Second action in a task footer or card foot?}
  H -->|yes| I[Button outline-pill or secondary]
  H -->|no| J[Button secondary / ghost]
  J --> K{Icon only?}
  K -->|yes| L[Button ghost size=icon-touch]
```

## Tests

`Button` is a React Native component; the Node test suite has no renderer for it (no local e2e, no device automation),
so the checks are the typecheck, lint, the suite, the Android bundle and the owner's phone pass. Nothing here changes
scoring or stored data, so no golden-value test applies. `src/ui/cn.test.ts` already covers the class overriding this
change relies on.

## Phone checks

See the test notes; in short: the Delete everything button on Profile, Reset on Goals, Restore default on Customize
Home, Save on Edit dashboard, and a pass over onboarding and Coach › Chats.
