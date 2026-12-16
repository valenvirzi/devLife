/** The part of `navigator` that vibration needs. Injectable for tests. */
export type VibrationNavigator = { vibrate?: (pattern: number[]) => boolean };

function currentNavigator(): VibrationNavigator | undefined {
  return typeof navigator === "undefined" ? undefined : navigator;
}

/** True when this browser exposes `navigator.vibrate` (Android Chrome does; iOS Safari does not). */
export function canVibrate(nav: VibrationNavigator | undefined = currentNavigator()): boolean {
  return typeof nav?.vibrate === "function";
}

/**
 * Vibrates with a pattern. It returns false, and never throws, where vibration
 * is missing or refused, so browsers without it log nothing.
 */
export function vibrate(
  pattern: readonly number[],
  nav: VibrationNavigator | undefined = currentNavigator(),
): boolean {
  const vibrateFn = nav?.vibrate;
  if (!nav || typeof vibrateFn !== "function") return false;
  try {
    return vibrateFn.call(nav, [...pattern]);
  } catch {
    return false;
  }
}
