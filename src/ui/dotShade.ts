// The dot tile's pure part: which shade one cell takes when the comet's head is on another. It lives here, outside the
// component, so the ring order (clockwise) and the wrap can be tested in Node; the component calls it from its worklet.
export const DOT_REST = 0.14;

/**
 * The opacity of perimeter cell `i` when the head is on `head` (both 0–7, clockwise from the top left). The head is
 * full, the two cells it has just left are 55 % and 30 %, the rest rest. The centre, cell 8, never runs. `"worklet"`
 * lets `useAnimatedStyle` call it on the UI thread.
 */
export function dotShade(head: number, i: number): number {
  "worklet";
  if (i === 8) return DOT_REST;
  const behind = (head - i + 8) % 8;
  return behind === 0 ? 1 : behind === 1 ? 0.55 : behind === 2 ? 0.3 : DOT_REST;
}
