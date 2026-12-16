/** Normalizes taps to a performance in [0, 1]. */
export function debugTapPerformance(taps: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(1, Math.max(0, taps / target));
}
