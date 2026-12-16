import { useGameStore } from "../store/useGameStore";
import { subscribeFeedback } from "./feedbackBus";
import { feedbackToBurst, feedbackToReveal } from "./celebrationMap";
import { useCelebrationStore } from "./celebrationStore";

let unsubscribe: (() => void) | null = null;

/**
 * Connects the feedback bus to the celebration layer: reveal overlays go into
 * the reveal queue and banner bursts into the burst layer (GDD 05 · reward ladder).
 */
export function startCelebrationFeed(): () => void {
  if (unsubscribe) return unsubscribe;
  unsubscribe = subscribeFeedback((event) => {
    const reveal = feedbackToReveal(event, {
      equipTheme: (themeId) => useGameStore.getState().setTheme(themeId),
    });
    if (reveal) useCelebrationStore.getState().enqueueReveal(reveal);

    const burst = feedbackToBurst(event);
    if (burst) useCelebrationStore.getState().addBurst(burst);
  });
  return unsubscribe;
}
