# Energy Bank: one continuous bar

Owner request (2026-11-29): make the Energy Bank progress bar a single, fluid bar, in the design system.

## What the owner sees

Home's Energy Bank card keeps the value on the left ("62%"). The 48 separate ticks to its right are replaced by one bar:

```
 before:  62%   ||||||||||||||||||||||||||||||::::::::::::::::::::::::::
 after:   62%   ██████████████████████████████░░░░░░░░░░░░░░░░░░░░░░░░░
```

- **Fill**: the value's band colour, as the ticks had (`DATA_COLORS[recoveryColor(value)].bg`: red, yellow or green).
- **Track**: `bg-dial-track`, the token for an empty meter (spec §2.3).
- **Shape**: 12 px tall (`h-3`, the ZoneBars height), `rounded-xs` corners (`BAR_CORNERS`). Bars in Pulse are square
  with barely softened corners and never pill ends (`src/ui/radius.ts`). The bar is centred on the value label's 32 px
  row.
- **Motion**: the fill grows from empty to the value when the card appears, and slides to a new value after a sync.
  It uses the arrival tokens that already exist: `DURATION.enter` (300 ms) with `EASE.outExpo`. With reduced motion
  on, it shows at the value at once.
- **No data / reason**: the empty track, value "--", as before.
- **Accessibility**: unchanged. The bar is still one `adjustable` element with "Energy 62 percent".

The marker variant (Pace of Aging, training load, percentile) keeps its ticks, because a ruler reads by its marker.

## Files

| File | Change |
|---|---|
| `src/ui/metrics/TickScale.tsx` | The `meter` variant draws `MeterBar`, a track with an animated fill, in place of the ticks |
| `src/dev/kit/metrics.tsx` | The kit entry's description says "bar" |
| `docs/design/spec.md` | §5.15 TickScale meter and §2.7 motion get the bar and its fill motion |

No query, Store, pipeline or token change. No `SCORING_VERSION` or `IMPORT_VERSION` bump. No new copy.

## Out of scope

- The Energy Bank chart under the bar.
- The marker variant.

## Phone checks

1. Home › Energy Bank shows one continuous bar right of the percent. It fills to the percent in red, yellow or green
   with the same colour the ticks had.
2. Opening Home, the fill glides in from the left in well under a second.
3. Pull to sync: if the level changes, the bar glides to the new level.
4. With Settings › Accessibility › Remove animations on, the bar shows full at once.
5. Light and dark theme: the empty part of the bar is visible against the card.
