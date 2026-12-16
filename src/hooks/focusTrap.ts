export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * Where Tab should land next inside a trap, or `null` to let the browser move
 * focus normally. `index` is the active element's position in `count`
 * focusables (-1 when focus is outside the list).
 */
export function nextTrapIndex(
  count: number,
  index: number,
  shiftKey: boolean,
): number | null {
  if (count === 0) return null;
  if (index === -1) return shiftKey ? count - 1 : 0;
  if (shiftKey && index === 0) return count - 1;
  if (!shiftKey && index === count - 1) return 0;
  return null;
}
