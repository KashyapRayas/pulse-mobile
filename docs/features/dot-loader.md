# Dot loader: one linear, dot-matrix loader for the tab roots and the coach

Request (2026-12-07): "Make the loaders in all four screens and for AI chat more linear and opencode-like, with dot
matrix and cursor type shaded loaders."

## What the owner sees

One loader everywhere a screen is working without a number: a row of small square cells with a bright block cursor
sweeping left to right, and three shaded steps trailing behind it. It reads as a terminal cursor crossing a matrix, in
Pulse's restrained monochrome (Linear's calm, opencode's dots).

1. **Home.** While Home loads, the magnifier's 40 px slot in the header carries the loader. When the data arrives the
   magnifier takes the slot, in place, with no shift.
2. **Health, Journal, More.** While the page loads, the header's right slot carries the loader in place of the sync
   status. When the page arrives the sync status returns, in place.
3. **Coach.** The loader replaces the breathing mark and the shimmer in "Thinking…", the spinner and shimmer on a
   running tool call, and the three waving dots under a streaming answer; it also sits above the chat skeleton while a
   saved chat opens.
4. **Reduced motion.** The loop does not start: the row stays as a faint static dotted rule. No movement, same layout.

Everything else is unchanged: the skeletons keep their own boxes and their 2 s pulse (spec §5.19), so the page does
not move when data arrives, and no copy changed.

```mermaid
flowchart LR
  L[Page or chat starts] --> W[Header slot / thinking line shows DotLoader]
  W --> D{Data or answer?}
  D -- no --> W
  D -- yes --> R[Loader leaves: sync status, magnifier, answer]
```

## Design

- **Shape:** a 1×N matrix of 3 px cells (inline) or 4 px cells (header), 3–4 px apart, with one cursor block two pixels
  taller than the cells and a three-step trail at 50 / 28 / 14 % opacity. The head covers a cell; the trail shades the
  cells behind it, so the row reads as a shaded cursor, not a strobe.
- **Motion:** one shared value drives one `translateX` on the UI thread (Reanimated 4). The cursor enters two cells
  before the row and leaves two cells after it, so the loop restart happens off-screen. 1.1 s per pass, linear: it is
  constant motion, so an eased curve would make it pulse.
- **Placement:** the header slot for a page, the working line for the chat. The loader is decorative
  (`accessibilityElementsHidden`); the page's existing live-region "Loading…" text and the chat's live regions carry
  the state to a screen reader.
- **Tones:** `bg-coach` in the chat, `bg-muted-foreground` in a header, so it follows the theme through classes.

Design skills applied: `ux-design` (loading matches the shape of the result, no layout shift, reduced motion, the state
is announced, the indicator is not colour-only), `emil-design-eng` (constant motion uses a linear curve; timings short
enough to read as working; never animate layout properties), `animate-expo` (Reanimated, transform and opacity only, on
the UI thread, reduced motion ships with it). `review-animations` is not installed in this session; the `animate-expo`
rules stand in for its review.

## Files

| File | Change |
|---|---|
| `src/ui/DotLoader.tsx` (new) | The loader: sizes, tones, count, the cursor and its trail |
| `src/dev/kit.tsx` | A kit entry for `DotLoader`, beside `Skeleton` |
| `src/ui/shells/Header.tsx` | `TitleHeader` takes `loading` and shows the loader in its right slot |
| `src/ui/shells/PageShell.tsx` | Passes `loading` to `TitleHeader` |
| `src/screens/home/HeaderActions.tsx` | Takes `loading`; the loader takes the magnifier's slot |
| `src/screens/home/HomeSkeleton.tsx` | Passes `loading` to `HomeHeaderActions` |
| `src/screens/coach/Coach.tsx` | The thinking line and the streaming line use the loader |
| `src/screens/coach/ToolSteps.tsx` | The running tool line uses the loader |
| `src/screens/coach/CoachScreen.tsx` | The chat skeleton shows the loader |
| `src/screens/coach/Motion.tsx` | Keeps only the chat's timings; `Shimmer`, `Spinner`, `Breathing`, `TypingDots` go |
| `docs/design/spec.md`, `docs/features/chat-experience.md`, `docs/learning.md` | The loader and the chat motion |

## Data and scoring

- No Store, query, action, scoring, import or Health Connect change. No `SCORING_VERSION` or `IMPORT_VERSION` bump.
- No network call, no new dependency, no native config: Reanimated 4 and NativeWind are already in the app.

## Out of scope

- Restyling every skeleton bar (the owner chose the indicator, not the bars): the 2 s pulse and the skeletons stay.
- The two local spinners outside the coach (`CheckInPage`, Settings › Data source): they are a different pattern, not
  the page or chat loader.
- The streaming caret at the end of prose: the loader carries the working state; no text caret is added.
- `DetailShell` pages (reports, recovery, strain, sleep and the rest): they were not part of "all four screens".

## Phone checks

1. Open Home after a cold start. The header shows the dot row with a cursor sweeping; when the page loads, the
   magnifier replaces it in the same spot. Nothing below moves.
2. Open Health, Journal and More cold. The loader sits where the sync time sits, then swaps back without the title or
   the page moving.
3. Open Coach on an empty chat and ask something. "Thinking…" has the dot row beside it (no breathing mark, no
   shimmer). If it looks things up, the step line has the dot row too.
4. While an answer streams, the dot row runs under the words until it finishes.
5. Open a saved chat from Chats. The loader shows above the message placeholders while it loads.
6. Turn on Remove animations in Android's accessibility settings (or Developer options) and open a page: the row is
   still there, faint and still.
