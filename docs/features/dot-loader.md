# Dot loader: a dot-matrix tile for the tab roots and the coach

Request (2026-12-07): "Make the loaders in all four screens and for AI chat more linear and opencode-like, with dot
matrix and cursor type shaded loaders." Then, on the first test build: "One where it's within a small square and has
multiple dots with a particular matrix animation in white running around."

Reference: Mobbin's dot-matrix loading states (Cofounder and Searchable's block matrices, Fitbit, Genie and SmartThings'
dot clusters). Linear Mobile's own loader is a ray spinner and Cursor and OpenCode are not in Mobbin, so the shape is
Pulse's own: the terminal dot-matrix idea in a tile a header can carry.

## What the owner sees

A small rounded square, 21 px (inline) or 28 px (header), holding a 3×3 matrix of white dots. A three-dot comet — a lit
head, two steps of shade — runs clockwise around the eight perimeter dots, one step every 150 ms. The centre dot rests.
It reads as a tiny terminal cursor walking a matrix, not a spinner.

1. **Home.** While Home loads, the magnifier's 40 px slot in the header carries the tile. When the data arrives the
   magnifier takes the slot, in place, with no shift.
2. **Health, Journal, More.** While the page loads, the header's right slot carries the tile in place of the sync
   status. When the page arrives the sync status returns, in place.
3. **Coach.** The tile replaces the breathing mark and the shimmer in the working line, the spinner and shimmer on a
   running tool call, and the three waving dots under a streaming answer; it also sits above the chat skeleton while a
   saved chat opens. The working line is picked from two pools: "Reading the question", "Sizing it up", "Connecting the
   dots" before the first lookup, and "Putting it together", "Weighing the options" after them. No line ends in dots:
   the tile is the moving dots.
4. **Reduced motion.** The loop does not start: the head rests at the top left with two steps of its tail. No movement,
   same footprint.

Everything else is unchanged: the skeletons keep their own boxes and their 2 s pulse (spec §5.19), so the page does
not move when data arrives, and only the working and step lines changed.

```mermaid
flowchart LR
  L[Page or chat starts] --> W[Header slot / thinking line shows the tile]
  W --> S[Comet runs the eight perimeter dots]
  S --> D{Data or answer?}
  D -- no --> S
  D -- yes --> R[Tile leaves: sync status, magnifier, answer]
```

## Design

- **Shape:** a 3×3 matrix: 3 px dots 3 px apart in the 21 px tile, 4 px dots 4 px apart in the 28 px one, on a rounded
  tile with a hairline border and a 3 % foreground fill. White through the `foreground` token, so it stays legible in
  the light theme too (where `foreground` is near-black; a hard-coded white would vanish).
- **Motion:** the eight perimeter cells are the eight steps. One shared value steps the head every 150 ms on the UI
  thread; only opacity changes. The head is full strength, the two cells it just left are 55 % and 30 %, the rest 14 %,
  and the centre rests at 14 %. Under reduced motion the head and its tail are drawn statically.
- **Placement:** the header slot for a page, the working line for the chat. The tile is decorative
  (`accessibilityElementsHidden`); the page's live-region "Loading…" text and the chat's live regions carry the state.
- **Size:** 21 px fits the chat's 24 px line; 28 px fits the 40 px header slot and the 44 px title row.

Design skills applied: `ux-design` (loading matches the shape of the result, no layout shift, reduced motion, the state
is announced, the indicator is not colour-only), `emil-design-eng` (constant motion uses a linear curve; the step is
short enough to read as working; never animate layout properties), `animate-expo` (Reanimated, opacity only, on the UI
thread, reduced motion ships with it). `review-animations` is not installed in this session; the `animate-expo` rules
stand in for its review.

## Files

| File | Change |
|---|---|
| `src/ui/DotLoader.tsx` (new) | The tile, the 3×3 matrix, the comet and its shade |
| `src/ui/dotShade.ts` (new) + test | The ring order and the head/tail shade, called from the tile's worklet; covered in Node |
| `src/dev/kit.tsx` | A kit entry for `DotLoader`, beside `Skeleton` |
| `src/ui/shells/Header.tsx` | `TitleHeader` takes `loading` and shows the tile in its right slot |
| `src/ui/shells/PageShell.tsx` | Passes `loading` to `TitleHeader` |
| `src/screens/home/HeaderActions.tsx` | Takes `loading`; the tile takes the magnifier's slot |
| `src/screens/home/HomeSkeleton.tsx` | Passes `loading` to `HomeHeaderActions` |
| `src/screens/coach/Coach.tsx` | The thinking line and the streaming line use the tile |
| `src/screens/coach/ToolSteps.tsx` | The running tool line uses the tile |
| `src/screens/coach/CoachScreen.tsx` | The chat skeleton shows the tile |
| `src/screens/coach/Motion.tsx` | Keeps only the chat's timings; `Shimmer`, `Spinner`, `Breathing`, `TypingDots` go |
| `docs/design/spec.md`, `docs/features/chat-experience.md`, `docs/learning.md` | The tile and the chat motion |

## Data and scoring

- No Store, query, action, scoring, import or Health Connect change. No `SCORING_VERSION` or `IMPORT_VERSION` bump.
- No network call, no new dependency, no native config: Reanimated 4 and NativeWind are already in the app.

## Out of scope

- Restyling every skeleton bar (the owner chose the indicator, not the bars): the 2 s pulse and the skeletons stay.
- The two local spinners outside the coach (`CheckInPage`, Settings › Data source): they are a different pattern, not
  the page or chat loader.
- The streaming caret at the end of prose: the tile carries the working state; no text caret is added.
- `DetailShell` pages (reports, recovery, strain, sleep and the rest): they were not part of "all four screens".

## Phone checks

1. Open Home after a cold start. A small square with a 3×3 dot matrix sits in the header, the white comet running
   clockwise; when the page loads, the magnifier replaces it in the same spot. Nothing below moves.
2. Open Health, Journal and More cold. The tile sits where the sync time sits, then swaps back without the title or the
   page moving.
3. Open Coach on an empty chat and ask something. The tile sits beside a short working line ("Reading the question",
   "Sizing it up", "Connecting the dots"; a different one on another question), with no trailing dots. If it looks
   things up, the step line has the tile too, and a "Putting it together" line follows the lookups.
4. While an answer streams, the tile runs under the words until it finishes.
5. Open a saved chat from Chats. The tile shows above the message placeholders while it loads.
6. Turn on Remove animations in Android's accessibility settings (or Developer options), restart Pulse, and open a page:
   the tile is still, with its head and tail frozen. Reanimated reads this setting at launch.
