# Illness insights and escalating alerts

## What the owner will see

A new **Illness insights** screen at `/health/illness`, linked from Health Monitor, a raised Home alert, search, and illness notifications. It will:

- show the selected night's combined signal as quiet, worth watching, mild, raised, strong, suppressed, or matching a feeling-unwell check-in;
- explain that signal strength is not a diagnosis, probability, or disease-severity score;
- show the four illness inputs (resting heart rate, HRV, respiratory rate, and skin-temperature deviation) against their own recent baselines, including which ones contributed;
- add a specific explanation using the changed vitals, current Recovery against the prior seven scored days, and any logged symptoms or feeling-unwell check-ins;
- draw a 30-night signal history and group the last 90 nights into multi-day signal episodes with their peak and recurring contributors;
- provide a calibration workflow while fewer than 14 usable RHR/HRV nights exist in the prior 30-night window: wear Fitbit overnight, sync through Google Health to Health Connect, and enable Health Monitor notifications;
- link directly to the existing symptom log and Journal check-in, all kept on the phone;
- say plainly that Pulse cannot diagnose illness or detect emergencies, with urgent-care guidance for severe or worsening symptoms.

The existing Health Monitor notification setting remains the single opt-in. Raised illness alerts open the new screen. A **strong body-strain signal** (score at least 75 with at least three corroborating vitals) can escalate after an earlier raised alert, once per level per day, without repeating while the level holds. It is never called severe disease.

```mermaid
flowchart LR
  HC[Fitbit via Health Connect] --> HM[Stored nightly Health Monitor]
  J[Symptoms and feeling-unwell check-ins] --> Q[Illness insights query]
  HM --> Q
  Q --> S[Illness insights screen]
  HM --> N{Notification level rose?}
  N -->|raised or strong| L[Local notification]
  L --> S
  Q --> C{14 baseline nights?}
  C -->|no| W[Wear, sync, enable alerts workflow]
  C -->|yes| E[Personal changes and 90-night episodes]
```

## Files to change

- `src/core/algorithms/illnessTimeline.ts` and test: pure strong-signal gate and causal episode grouping.
- `src/queries/illnessExtras.ts` and test: Pulse-only view model over stored scores, journal entries, and symptom logs. No `Store` interface change.
- `src/screens/health/IllnessScreen.tsx`, `app/health/illness.tsx`, `app/_layout.tsx`: the new screen, route and onboarding guard.
- `src/screens/health/HealthScreen.tsx`, `src/screens/health/MonitorScreen.tsx`, `src/screens/home/HomeScreen.tsx`, `src/lib/search.ts`: entry points.
- `src/background/decide.ts`, `src/background/smart.ts`, `src/background/smart.test.ts`: deep links and strong-level escalation using existing local notifications and markers.
- `src/i18n/locales/en/illness.json`, i18n registration, and notification catalogue entries in the existing translated locales.
- `docs/design/spec.md`, `AGENTS.md`, `docs/review-standard.md`, `docs/learning.md`, and this plan: spacing and placeholder rules, screen decisions, and the SDK 57 local-notification/deep-link choice.

The halo checkout named by `AGENTS.md` is not present on this machine, so the existing ported implementations are the available reference. New query code stays in a Pulse-only `*Extras.ts` file. SDK 57 notification documentation was checked; the feature uses the existing `expo-notifications` local send and response deep-link flow and adds no permission or package.

## Data and scoring effects

- `SCORING_VERSION`: **no bump**. Nothing changes in the pipeline or its stored scores.
- `IMPORT_VERSION`: **no bump**. No Health Connect mapping or source changes.
- No new Health Connect reads/writes, network calls, accounts, native edits, database tables, or shared `Store`/UI-kit changes.
- Signal history uses each night's already stored causal result. A later night cannot alter an earlier episode.
- Missing baseline, night, vital, Recovery, or symptom data remains missing; no default or fabricated values.

## Explicitly out

- Naming or predicting a disease, infection, fever, or medical severity.
- Emergency detection or a promise that normal-looking vitals rule out illness.
- New symptom severity storage, another notification setting, push notifications, or cloud analysis.
- Blood-pressure diagnosis or changes to the existing blood-pressure feature.

## Phone checks

1. Open the seeded illness period from Health Monitor and confirm the contributors, Recovery comparison, symptom links, 30-night history, and grouped episode agree with the selected dates.
2. Open a quiet night and a night without data; confirm honest quiet/missing states and no invented baseline comparisons.
3. Use a new/calibrating profile; confirm the 14-night progress and wear/sync/notification workflow.
4. Log symptoms and a feeling-unwell check-in from the screen; confirm they appear as context and remain after reopening Pulse.
5. Enable Health Monitor notifications and background sync; confirm a raised alert opens Illness insights on the correct night, including from a cold start.
6. Confirm a strong three-vital escalation can follow a raised alert but does not repeat while the strong level holds.
7. Check the disclaimer and urgent-care guidance, small-screen wrapping, dark/light themes, and English/pseudo-localised layouts.
8. Check every empty or missing section against the 12/16/8 spacing rules: chart and list captions, unavailable vital rows, the Recovery reason, empty symptoms before its two buttons, empty episodes before their caption, and the full loading placeholders.
