import { subscribeFeedback } from "./feedbackBus";
import { feedbackToToast } from "./feedbackMap";
import { toast } from "../store/useToastStore";

let unsubscribe: (() => void) | null = null;

export function startFeedbackBridge(): () => void {
  if (unsubscribe) return unsubscribe;
  unsubscribe = subscribeFeedback((event) => {
    const feedbackToast = feedbackToToast(event);
    if (!feedbackToast) return;
    if (feedbackToast.type === "success") toast.success(feedbackToast.message);
    if (feedbackToast.type === "error") toast.error(feedbackToast.message);
    if (feedbackToast.type === "warning") toast.warning(feedbackToast.message);
    if (feedbackToast.type === "info") toast.info(feedbackToast.message);
  });
  return unsubscribe;
}
