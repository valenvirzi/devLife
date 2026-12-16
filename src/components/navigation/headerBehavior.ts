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

/** Four taps on the settings gear, each within this window of the last, unlock every theme. */
export const TESTER_TAP_WINDOW_MS = 1500;
export const TESTER_TAP_COUNT = 4;

export interface TesterTapState {
  count: number;
  last: number;
}

export interface TesterTapResult {
  next: TesterTapState;
  /** The fourth tap of a streak: unlock every theme. */
  unlock: boolean;
  /** Keep the player on the current page (the taps after the first one). */
  suppressNavigation: boolean;
}

/**
 * TEMPORARY tester shortcut (kept until the owner removes it shortly before
 * launch, see `docs/gdd/README.md`): the first tap of a streak navigates to
 * Settings as usual; the taps after it stay put, and the fourth unlocks every theme.
 */
export function nextTesterTap(state: TesterTapState, now: number): TesterTapResult {
  const count =
    now - state.last < TESTER_TAP_WINDOW_MS ? state.count + 1 : 1;
  if (count < 2) {
    return { next: { count, last: now }, unlock: false, suppressNavigation: false };
  }
  if (count >= TESTER_TAP_COUNT) {
    return { next: { count: 0, last: now }, unlock: true, suppressNavigation: true };
  }
  return { next: { count, last: now }, unlock: false, suppressNavigation: true };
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
