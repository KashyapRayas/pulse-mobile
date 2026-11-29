# Energy Bank: wider ticks with a gradient

Owner request (2026-11-29): make the Energy Bank progress bar fluid, in the design system. A first build drew one
continuous bar that glided in; on the phone the owner asked to go back to the ticks, wider, with a subtle colour
gradient. This is what ships.

## What the owner sees

Home's Energy Bank card keeps the value on the left ("62%") and the segmented meter on the right, with:

```
 before:  62%   ||||||||||||||||||||||||||||||::::::::::::::::::::::::::   48 ticks, 2 px, pill ends
 after:   62%   ▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍::::::::::::                         32 ticks, 4 px, 2 px corners
```

- **Ticks**: 32, each 4 px wide (`w-1`) and 20 px tall, as before. Fewer ticks, so that 4 px ticks still fit beside the
  label on a 320 px phone. Corners are `rounded-xs` (`BAR_CORNERS`): bars in Pulse are square with barely softened
  corners, never pill ends (`src/ui/radius.ts`). At 2 px wide the old pill ends looked square anyway.
- **Gradient**: the filled ticks keep the value's band colour (red, yellow or green, `recoveryColor`). The first is
  that colour mixed 55 % into the track (`--dial-track`), and each tick after it deepens evenly to the full colour at
  the value. The mix uses the theme's own track, so the gradient reads the same in light and dark.
- **Empty ticks**: `bg-dial-track`, as before.
- **No data / reason**: all ticks empty, value "--", as before.
- **Motion**: none, as before.
- **Accessibility**: unchanged: one `adjustable` element, "Energy 62 percent".

The marker variant (Pace of Aging, training load, percentile) is unchanged: 48 thin ticks.

## Files

| File | Change |
|---|---|
| `src/ui/metrics/TickScale.tsx` | The `meter` variant: 32 ticks, `w-1`, `BAR_CORNERS`, a per-tick colour from `mix()` |
| `docs/design/spec.md` | §5.15 TickScale meter; the `style` rule in §10 names the tick gradient |

No query, Store, pipeline or token change. No `SCORING_VERSION` or `IMPORT_VERSION` bump. No new copy.

## Phone checks

1. Home › Energy Bank: the ticks right of the percent are wider than before and fewer, with slightly rounded square
   ends.
2. The filled ticks shade from a softer tone at the left to the full red, yellow or green at the level.
3. Light and dark theme: the gradient and the empty ticks are both visible against the card.
4. Pace of Aging (Health tab) still shows its thin tick ruler, unchanged.
