// The coach's quick timings: arrivals in 180 ms and springs that land without lingering (snappier than the kit's 300 ms
// enter). The loaders themselves are the shared DotLoader (src/ui/DotLoader.tsx).
export const SNAP = 180;
export const SNAP_SPRING = { damping: 24, stiffness: 420, mass: 0.7 } as const;
