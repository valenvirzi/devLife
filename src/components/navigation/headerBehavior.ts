/**
 * Pure rules for the Header (GDD 06 · Header & navigation). No React, no DOM:
 * the Header reads the scroll position and the clock and calls these.
 */

/** Scrolled past this, the header collapses to one row. */
export const COMPACT_HEADER_ON_PX = 48;
/**
 * Back to the full header only above this, so the header does not flicker
 * when the page height changes at the threshold.
 */
export const COMPACT_HEADER_OFF_PX = 24;

/** Whether the header is compact after a scroll position is observed. */
export function nextCompactHeader(wasCompact: boolean, scrollY: number): boolean {
  if (scrollY > COMPACT_HEADER_ON_PX) return true;
  if (scrollY <= COMPACT_HEADER_OFF_PX) return false;
  return wasCompact;
}

/** Cash as the header shows it: whole dollars, a leading minus for debt. */
export function formatCash(value: number): string {
  return value < 0
    ? `-$${Math.abs(Math.round(value)).toLocaleString()}`
    : `$${Math.round(value).toLocaleString()}`;
}

/** Share of the way to the next level, clamped for the level ring. */
export function levelRingPercent(currentXp: number, xpForNextLevel: number): number {
  if (xpForNextLevel <= 0) return 0;
  return Math.min(100, Math.max(0, (currentXp / xpForNextLevel) * 100));
}
