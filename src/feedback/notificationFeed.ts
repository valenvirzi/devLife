import { useGameStore } from "../store/useGameStore";
import { subscribeFeedback } from "./feedbackBus";
import { feedbackToNotification } from "./feedbackMap";
import { notify } from "./notifications";

let unsubscribe: (() => void) | null = null;

/**
 * Connects the feedback bus to the notification pills. Store actions emit
 * FeedbackEvents; this subscriber maps them through feedbackMap and shows them.
 */
export function startNotificationFeed(): () => void {
  if (unsubscribe) return unsubscribe;
  unsubscribe = subscribeFeedback((event) => {
    const input = feedbackToNotification(event, {
      undoSale: (sale) => {
        useGameStore.getState().undoSale({
          shopItemId: sale.shopItemId,
          refund: sale.refund,
          focusPenaltyApplied: sale.focusPenaltyApplied ?? 0,
        });
      },
    });
    if (input) notify(input);
  });
  return unsubscribe;
}
