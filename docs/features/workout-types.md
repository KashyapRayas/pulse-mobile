# Every sport, and a "workout detected" prompt

Status: planned, 2026-12-05. Branch `feat/workout-types`.

## The request

Google Health noticed a racket-sport session by itself and asked about it. Pulse showed the same time as plain cycling,
because:

1. The live recorder offers six sports (walk, run, cycle, strength, HIIT, other) and the manual log eighteen, none of
   them a racket sport.
2. A workout Google Health typed as badminton or tennis reaches Pulse with its real Health Connect type, but every type
   that is not a run, ride, walk or strength session is shown as a generic "Workout" with a stopwatch.
3. Pulse's own detector (sustained elevated heart rate, `src/core/algorithms/autoWorkout.ts`) can only say walking,
   running or "cardio", puts it on the Activities list as a grey row and never tells the owner.

## What the owner will see

- **A full sport list** (about 70 sports, grouped by family) in the live recorder's picker, in the log form and for
  imported workouts: racket sports (badminton, tennis, squash, padel, pickleball, table tennis, racquetball), team and
  court sports, water, winter, combat, gym, mind-body, machines, outdoor. Search and "Most recent" as today.
- **Imported workouts keep their sport**: a Health Connect `BADMINTON` session is called Badminton with the racket
  family's glyph, not "Workout".
- **A notification when Pulse notices a workout** ("Workout detected: 54 min, probably badminton. Tap to log it"). It
  opens the log form already filled with the start, the length and the likely sport, with the other likely sports as
  one-tap choices (no sport is pre-picked unless the owner's own history backs it). Saving writes the session to Health Connect, as any logged workout, so Google Health shows it too.
- **The detected row on Activities is tappable** and opens the same prefilled form.
- A switch under Settings › Notifications turns the prompt off. It is on from the start (the other alerts start off), because
  it only does anything once Pulse has the notification permission it already asks for when a workout starts.

## What "accurate" means here

Heart rate and steps cannot separate badminton from tennis or squash: they look the same on a wrist. So detection
is in two layers, and the app says which layer spoke:

1. **Health Connect's own label wins.** When Google Health (or any app) already wrote a typed session, Pulse shows that
   sport and never prompts for the window. This is what fixes the owner's case.
2. **Pulse's own guess for windows nobody labelled**:
   - A signature of the window: minutes, share of the heart-rate reserve, how much the pulse swings, number of surges,
     share of minutes on foot, step cadence and how stop-and-go it is.
   - The rules put it in a family (steady running, walking or hiking, steady no-steps cardio such as cycling or rowing,
     stop-and-go racket or court play, low-intensity strength or mind-body).
   - Then the owner's own history sharpens it: every past session Health Connect labelled has a stored signature, and
     the nearest ones vote (k-nearest neighbours on standardised features). Only when at least three past sessions are
     close and agree does Pulse name one sport; otherwise it names the family and lists the likely sports ordered by how
     often the owner does them. It never states a sport it cannot back.

```mermaid
flowchart TD
  HC["Health Connect sessions<br/>(Google Health, Pulse, others)"] -->|typed| Show["Shown with their sport"]
  HR["Heart rate + steps"] --> Det["autoWorkout: window with no session"]
  Det --> Sig["signature"]
  Sig --> Rules["family rules"]
  Sig --> Knn["owner's labelled history (kNN)"]
  Rules --> Guess["guessSport: sport, or family + ranked list"]
  Knn --> Guess
  Guess --> Notif["notification (once per window)"]
  Guess --> Row["Detected row on Activities"]
  Notif --> Form["Log form prefilled"]
  Row --> Form
  Form -->|save| HC
```

Rules of the prompt: it waits until the window ended at least 8 minutes ago (the sync lags the band and a pause in play
is not the end), drops one older than 6 hours, sends one notification for the newest window and marks older ones as
seen, and never repeats a window. The log form opens on a sport only when the guess is backed by the owner's history; for a
family-only guess the owner picks, with the likely sports one tap away. The guess is display only: it reads all the
labelled history, including workouts after the window, and changes no score.

## Files

- `src/core/algorithms/sports.ts` (new) with `sports.test.ts`: the catalogue (key, Health Connect type and code, family,
  glyph, nearest recorder type), lookups from an `ExerciseTypeName`, and every Health Connect type mapped to a sport.
  Sports Health Connect has no code for (padel, pickleball, kickboxing, ...) save the nearest code with the sport's name as
  the title.
- `src/core/algorithms/sportGuess.ts` (new) with `sportGuess.test.ts`: `signatureOf`, `guessSport`.
- `src/core/algorithms/autoWorkout.ts`: windows carry `sig`; `AUTO_WORKOUT_VERSION` 3.
- `src/pipeline/stage1.ts`, `types.ts`: each activity and detected window stores its signature; `SCORING_VERSION` bump
  (what stage 1 stores changes), so history rescoring runs once after the update.
- `src/live/workout.ts`, `manualWorkout.ts`, `workoutRecorder.ts`: `sport` on the session, `LOG_TYPES` and `LOG_HC` come
  from the catalogue, the saved title and Health Connect code follow the sport; the six recorder types stay as the
  native module's `type`.
- `src/screens/workout/`: shared `SportPicker` (search, recent, grouped by family) used by Start and Log; Log reads
  `start`, `minutes`, `type`, `from=detected` and shows the suggestion row.
- `src/queries/common.ts`, `types.ts`, `ui/icons.ts`, `ui/metrics/ActivityCard.tsx`: name and glyph from the sport.
  `activityKind` (five kinds) is unchanged, so Activity Cost and strength logic do not move.
- `src/background/decide.ts`, `smart.ts`, `alerts.ts`, `settings.ts`, `notify.ts`: the `workout_detected` alert, its
  marker (windows already announced), the `workoutDetected` setting, the deep link.
- `src/screens/settings/`: the switch.
- `src/i18n/locales/*/workouts.json`, `notifications.json`, `settings.json`: sport names and the new copy, all eight
  languages.
- `docs/learning.md`: nothing (no new Expo choice). `docs/telemetry.md`: nothing (no new report codes).

## Data and scoring

- `SCORING_VERSION` +1 (stage 1 stores `sig`), so the owner's history rescoring runs once; no score value changes.
- `IMPORT_VERSION` unchanged: the import already keeps the Health Connect type.
- No `Store` interface change: `activities` and `detected` are JSON columns.
- The only Health Connect write is the same exercise session as the log form's today.

## Not in scope

- Real-time detection while the workout runs (the background task wakes every 15 to 30 minutes at best; the prompt comes
  after the workout, as soon as the data syncs and the window is at least 8 minutes old).
- Phone-motion sensing (the phone is rarely on the wrist) and any network service.
- Per-exercise Health Connect types (bench press, bicep curl and so on): imported as Strength.

## Design skills used

`ux-design` (the picker's hierarchy and search-first flow, honest "probably" wording, one clear action on the prompt
and the prefilled form), `emil-design-eng` (press states on rows and chips, no motion on the keyboard-driven search).
No new motion: the suggestion chips and rows reuse existing kit components, so there is nothing for the animation
skills to add.

## Phone checks

1. Home › Start activity › tap the sport: the list has racket sports (Badminton, Tennis, Squash, Padel, Pickleball,
   Table tennis), search "bad" finds Badminton, and the recent sports stay on top.
2. Start Badminton, finish it: the activity is called Badminton and uses the racket glyph; Google Health shows
   Badminton too.
3. Activities › a past Google Health racket-sport workout: shows its sport name and glyph, not "Workout".
4. Log a past activity: the sport row opens the same list; choose Padel, save: the activity reads Padel.
5. Settings › Notifications: "Workout detected" is on. After a workout Pulse has no session for, a notification arrives
   within about 30 minutes of the sync saying how long it was and what it probably was.
6. Tap it: the log form opens with the start and length filled in and the likely sports as chips; save makes it a real
   activity.
7. Activities › a grey Detected row: tapping it opens the same form.
8. Settings › Notifications: turn the switch off: no more prompts.
