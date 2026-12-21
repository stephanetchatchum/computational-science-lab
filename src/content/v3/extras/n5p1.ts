/** Project n5p1: guide steps (1-based) that are optional "Go further" extras, outside the one-week main path.
 *  The text says in one line what the extra adds. Main path: guide steps 1 to 4, 7 and 9 (shown as pages 1 to 6).
 *  The extras are called by name: Go further: profile (5), speedups (6), rotation curves (8). */
export const EXTRAS: Record<number, string> = {
  5: 'Profile the tree code and find where the time really goes, before changing anything.',
  6: 'Speed up the force loop in four measured, verified stages: memory layout, threads, SIMD and a GPU.',
  8: 'Measure your galaxy\'s rotation curve with and without its dark halo, and compare it with a real galaxy\'s.',
};
