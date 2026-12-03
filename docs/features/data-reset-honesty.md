# Data reset honesty

From the UX audit of 2026-12-03 (findings F1, F2, F3 of the Settings and Coach review; the only two S1s). Two Settings
confirmations say less than they do, and "Delete everything" does less than it says.

## What the owner will see

- **Delete everything** now deletes the Coach too: every saved chat, the API key in the phone's secure storage, the
  provider setup, the person's notes for the Coach and the consent. Afterwards Coach is as on a fresh install (asks for
  consent and a key again). Before, all of that stayed on the phone while the dialog said "everything".
- The first Delete dialog names what goes (imported data, scores, journal, logs, Coach chats and key, profile, settings),
  and says what can be exported first: the daily scores and the journal (More › Your data). It no longer implies an
  export of everything.
- **Use sample data** confirm names what it replaces: the imported data, **and the journal and logged entries**, which do
  not come back when the person later connects Health Connect again. The profile and the Coach are kept. The confirm
  button is red like the other destructive confirms, not the primary style.

- **Delete everything now removes what the dialog says.** Found in review: it only removed the source and own profile
  from AsyncStorage, so the workout and breathing logs, goals, weekly plan, nutrition targets, dashboard and home layout,
  the paired band, recent searches, dismissed hints and the appearance, language and haptics choices survived. The list
  is `src/state/resetKeys.ts`; a test fails on any new persisted `pulse.*` key that is in neither the reset list nor the
  kept list. Kept on purpose: the error-report choice (forgetting it would turn reports back on), the update cache, and
  the notification and background settings (the OS keeps the schedules they drive).
- **No restart needed.** Several modules read their key once and keep it in memory (goals, weekly plan, nutrition targets,
  the dashboard and home layout, recent searches, the band's remembered device and auto-connect choice), so deleting the
  stored keys alone left the old values on screen until the app restarted, and the next edit wrote them back.
  `src/state/resetCaches.ts` forgets each in memory (and the band disconnects) right after the keys are removed.
  The theme and language are put back to the phone's on screen at once too, the band's auto-connect goes to off (what a
  fresh start gives), and a failure while forgetting is reported (`reset.forget_failed`) without stopping the reset short
  of onboarding.
- The Coach's chats are deleted a second time after the wipe, so a reply that was still streaming cannot leave one behind.

## Files

| File | Change |
|---|---|
| `src/coach/storage.ts` | `eraseCoach(store)`: deletes the key, the setup (`pulse.coach.setup`: consent, provider, notes) and every chat |
| `src/state/app.ts` | `reset()` calls `eraseCoach` first (dynamic import, as it does for the workout recorder: `coach/storage` imports `state/app`) |
| `src/screens/settings/DataSource.tsx` | the sample confirm is destructive (`confirmVariant` default) |
| `src/i18n/locales/*/settings.json` | `delete.description`, `delete.descriptionFinal`, `source.sampleConfirmBody` in all 8 languages |
| `src/coach/storage.test.ts` | new: `eraseCoach` removes key, setup and chats |
| `docs/telemetry.md` | none: no new code |

No `Store` interface change (`deleteCoachChats()` already exists). `clearAll` still leaves the Coach chats, as its
interface comment says, because switching sample data and Health Connect must not touch them; only a full reset erases
them. No `SCORING_VERSION` or `IMPORT_VERSION` change.

```mermaid
flowchart TD
  D[Delete everything, confirmed twice] --> R[reset]
  R --> C[eraseCoach: key, setup, chats]
  C --> W[workouts, clearAll, widgets, photos, source, telemetry id]
  W --> O[onboarding]
```

## Stays out

- Turning export into a full export (it stays scores and journal; the copy now says so).
- The confirms on Reset goals and Reset weekly plan (audit F8, goes with the goals polish feature).
- The raw-error import failure screen (audit F4, goes with failed-state work).

## Phone checks

See the test notes. In short: set up the Coach with a key and have a chat, then Delete everything, finish onboarding, and
open Coach: it must ask for consent and a key and show no chats. Read the three confirmation texts.
