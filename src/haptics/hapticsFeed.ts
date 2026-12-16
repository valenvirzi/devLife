import { useGameStore } from "../store/useGameStore";
import { subscribeFeedback } from "../feedback/feedbackBus";
import { createHapticsDispatcher } from "./hapticsDispatcher";
import { vibrate } from "./vibrate";

let unsubscribe: (() => void) | null = null;

/**
 * Connects the feedback bus to vibration, gated by `settings.haptics`. On
 * browsers without `navigator.vibrate` the subscriber does nothing.
 */
export function startHapticsFeed(): () => void {
  if (unsubscribe) return unsubscribe;
  unsubscribe = subscribeFeedback(
    createHapticsDispatcher({
      isEnabled: () => useGameStore.getState().settings.haptics,
      vibrate: (pattern) => vibrate(pattern),
    }),
  );
  return unsubscribe;
}
