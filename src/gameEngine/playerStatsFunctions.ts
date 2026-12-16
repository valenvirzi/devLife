export interface MainStatUpdate {
  /** Energy or Focus spent by the action. Negative values are ignored. */
  cost?: number;
  /** Energy or Focus restored by the action. Negative values are ignored. */
  recovery?: number;
  /** When present the result is clamped into `0..max`; omit it to read the raw change. */
  max?: number;
}

/**
 * Applies a cost and/or recovery to a main stat (Energy or Focus).
 *
 * Omit `max` to get the unclamped result, which is how callers check whether an
 * action is affordable (`updateMainStat(current, { cost }) < 0`). Passing `max`
 * clamps into `0..max` for the actual update.
 */
export function updateMainStat(
  currentMainStat: number,
  update: MainStatUpdate = {},
): number {
  const cost = Math.max(0, update.cost ?? 0);
  const recovery = Math.max(0, update.recovery ?? 0);

  if (cost === 0 && recovery === 0) return currentMainStat;

  const nextMainStat = currentMainStat - cost + recovery;
  return typeof update.max === "number"
    ? clampStatValue(nextMainStat, update.max)
    : nextMainStat;
}

export function clampStatValue(value: number, maxValue: number): number {
  return Math.max(0, Math.min(value, maxValue));
}
