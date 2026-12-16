import { subscribeFeedback } from "./feedbackBus";
import { feedbackToFloaters } from "./floaterMap";
import { useFloaterStore } from "./floaterStore";

let unsubscribe: (() => void) | null = null;

/**
 * Connects the feedback bus to the floater layer. Store actions emit
 * FeedbackEvents; this subscriber maps them through floaterMap and queues them.
 */
export function startFloaterFeed(): () => void {
  if (unsubscribe) return unsubscribe;
  unsubscribe = subscribeFeedback((event) => {
    const inputs = feedbackToFloaters(event);
    if (inputs.length > 0) {
      useFloaterStore.getState().addFloaters(inputs);
    }
  });
  return unsubscribe;
}
