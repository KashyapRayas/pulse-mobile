// The dot tile's pure parts: the ring order and the shade one cell takes when the comet's head is on another. They live
// here, outside the component, so the clockwise order, the wrap and the centre can be tested in Node; the component
// calls the shade from its worklet.
export const DOT_REST = 0.14;

/** The nine cells in matrix coordinates: the perimeter clockwise from the top left, then the centre. */
export const DOT_CELLS = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
  [2, 2],
  [1, 2],
  [0, 2],
  [0, 1],
  [1, 1],
] as const;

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
