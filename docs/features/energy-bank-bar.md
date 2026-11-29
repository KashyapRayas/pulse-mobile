# Energy Bank: wider ticks with a hue gradient

Owner request (2026-11-29): make the Energy Bank progress bar fluid, in the design system. On the phone the owner
reviewed these designs in order:

1. One continuous bar that glided in. Not adopted: the owner asked for the ticks back.
2. Wider ticks fading from a soft tone of the band colour to the full colour. Not adopted.
3. A gradient between two neighbouring hues, approved from rendered pictures, then made stronger and darker. This
   is what ships.

## What the owner sees

Home's Energy Bank card keeps the value on the left ("62%") and the segmented meter on the right:

```
 before:  62%   ||||||||||||||||||||||||||||||::::::::::::::::::::::::::   48 ticks, 2 px, pill ends, one colour
 after:   62%   ▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍▍::::::::::::                         32 ticks, 4 px, 2 px corners, hue gradient
```

- **Ticks**: 32, each 4 px wide (`w-1`) and 20 px tall. There are fewer, so that 4 px ticks still fit beside the
  label on a 320 px phone. Corners are `rounded-xs` (`BAR_CORNERS`): bars in Pulse are square with barely softened
  corners, never pill ends (`src/ui/radius.ts`).
- **Gradient**: the filled ticks start at a darker neighbouring hue of the value's band colour and shift evenly to the
  band colour at the value:

  | Band | Start (`shiftHue`) | Reads as |
  |---|---|---|
  | green (≥ 67) | +30°, −16 lightness | deep teal → green |
  | yellow (34-66) | −18°, −16 | burnt amber → yellow |
  | red (< 34) | −16°, −16 | deep crimson → red |

  The start is computed from the theme's own band colour (`shiftHue` in `src/ui/color.ts`), so there are no new
  tokens, and the gradient follows light and dark.
- **Empty ticks**: `bg-dial-track`, as before.
- **No data / reason**: all ticks empty, value "--", as before.
- **Motion**: none, as before.
- **Accessibility**: unchanged: one `adjustable` element, "Energy 62 percent".

The marker variant (Pace of Aging, training load, percentile) is unchanged: 48 thin ticks.

## Files

| File | Change |
|---|---|
| `src/ui/metrics/TickScale.tsx` | The `meter` variant: 32 ticks, `w-1`, `BAR_CORNERS`, a per-tick colour from `shiftHue` and `mix` |
| `src/ui/color.ts` | `shiftHue(color, hue, lightness)`, beside `mix`, with tests in `color.test.ts` |
| `docs/design/spec.md` | §5.15 TickScale meter; the `style` rule in §10 names the tick gradient |

No query, Store, pipeline or token change. No `SCORING_VERSION` or `IMPORT_VERSION` bump. No new copy.

## Phone checks

1. Home › Energy Bank: the ticks right of the percent are wider than before and fewer, with slightly rounded square
   ends.
2. The filled ticks shift from a darker neighbouring colour at the left to the band colour at your level: deep teal to
   green, burnt amber to yellow, or deep crimson to red.
3. Light and dark theme: the gradient and the empty ticks are both visible against the card.
4. Pace of Aging (Health tab) still shows its thin tick ruler, unchanged.
