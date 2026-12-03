# Coach settings in the Settings design

From the owner's report (2026-12-03): the Coach settings screen does not follow the design layout and components of the
rest of Settings, for example its buttons. A code audit (ux-design) found the cause and the plan below.

## Cause

Every sibling Settings section puts each group in a `SectionShell variant="card"` and uses kit `Button`s under its
content. Coach settings drew all five of its actions as `SmallButton`, a 36 px ghost text pill that `controls.tsx`
documents for header and row-end use, so Change, Remove key, Delete chats, Turn off and Cancel looked identical and
the destructive ones looked neutral, while the confirmation they open is red. Three of its four groups had no card at all.

## What the owner will see

- **Coach settings**: four cards (Provider, About you, Activities, Chats). Change is a secondary button; Remove key (or
  Disconnect) and Delete chats are red-outlined buttons; Turn off, the biggest action, sits alone at the foot, red-outlined.
  16 px above each button group and 8 px between buttons, as the other sections.
- **Change provider** (and first-run setup): the heading is the section size, not a 24 px title larger than the page's own;
  provider pills and the "get a key" link are 44 px to touch, the link with an arrow that says it opens outside the app;
  Cancel is a full-width secondary button under the primary.
- **Chats**: an empty list and a failed load use the shared empty state, the failed one with a Try again button; the
  group cards lose 16 px of dead padding; a row shows a pressed state; "Show older chats" is a kit button.

## Files

`src/screens/coach/CoachSettings.tsx`, `CoachSetup.tsx` (`ConnectProvider` takes an optional `onCancel`),
`ChatsScreen.tsx`. No kit, token, Store or native change; no new i18n key (Try again is `common:actions.tryAgain`).

## Stays out

- Saving feedback for About you (audit I9-F10, needs a phone to confirm the blur save).
- The per-chat Ellipsis menu the spec describes (the trash icon stays; owner's call).
- Chat-surface controls under 44 px (`Coach.tsx`), a separate touch-target pass.
