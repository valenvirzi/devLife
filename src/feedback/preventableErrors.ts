/**
 * Errors the player can see coming. Their buttons render disabled with a reason
 * (GDD 05 · "Prevent instead of scold"), so they never raise an error notification.
 * Anything not listed here is an unexpected failure and still shows as danger.
 */
export const PREVENTABLE_ERROR_CODES: ReadonlySet<string> = new Set([
  "notEnoughEnergy",
  "insufficient_energy",
  "notEnoughMoney",
  "focus_already_full",
  "courseLocked",
  "courseAlreadyEnrolled",
  "courseAlreadyCompleted",
  "alreadyApplied",
  "taskAlreadyCompleted",
  "finalProjectAlreadyCompleted",
  "itemAlreadyOwned",
  "higherLifestyleTierActive",
]);

export function isPreventableError(code: string): boolean {
  return PREVENTABLE_ERROR_CODES.has(code);
}
