import type { FeedbackEvent } from "../feedback/feedbackEvents";
import { feedbackToVibration, type VibrationId, VIBRATION_PATTERNS } from "./patterns";

export interface HapticsDispatcherDeps {
  /** The schema v2 `settings.haptics` flag. */
  isEnabled: () => boolean;
  vibrate: (pattern: readonly number[]) => boolean;
}

/**
 * Builds the feedback-bus subscriber for haptics. It fires only when the
 * setting is on and the event has a pattern. Missing support is handled by the
 * injected `vibrate`, which returns false rather than throwing.
 */
export function createHapticsDispatcher(
  deps: HapticsDispatcherDeps,
): (event: FeedbackEvent) => void {
  return (event) => {
    if (!deps.isEnabled()) return;
    const id: VibrationId | null = feedbackToVibration(event);
    if (id === null) return;
    deps.vibrate(VIBRATION_PATTERNS[id]);
  };
}
