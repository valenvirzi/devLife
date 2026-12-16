import type { FeedbackEvent } from "../feedback/feedbackEvents";
import { isPreventableError } from "../feedback/preventableErrors";

/** The GDD 05 · Haptics vibration patterns, in milliseconds. */
export const VIBRATION_PATTERNS = {
  tick: [8],
  success: [12, 40, 12],
  warning: [30, 60, 30],
  celebration: [20, 30, 20, 30, 60],
} as const;

export type VibrationId = keyof typeof VIBRATION_PATTERNS;

/**
 * The one table that turns a FeedbackEvent into a vibration. Routine events
 * return null, so the phone is not buzzing all the time.
 */
export function feedbackToVibration(event: FeedbackEvent): VibrationId | null {
  switch (event.type) {
    // Work and squash ticks (GDD 05: "tick 8 ms (work, squash)").
    case "progressGained":
      return "tick";
    case "minigameAction":
      return event.action === "squash" ? "tick" : null;
    case "minigameResult":
      return event.grade === "F" ? "warning" : null;

    // Completed or claimed work.
    case "taskComplete":
    case "taskClaimed":
    case "purchase":
    case "saleUndone":
    case "crit":
      return "success";

    // Big moments.
    case "levelUp":
    case "hired":
    case "promoted":
    case "achievementUnlocked":
    case "themeUnlocked":
    case "courseComplete":
      return "celebration";
    case "runEnded":
      return event.outcome === "victory" || event.outcome === "horizon"
        ? "celebration"
        : "warning";

    // Setbacks.
    case "jobRejected":
    case "promotionDenied":
    case "fired":
    case "warning":
      return "warning";
    case "error":
      return isPreventableError(event.code) ? null : "warning";

    default:
      return null;
  }
}
