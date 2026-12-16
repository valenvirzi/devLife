import { useEffect, useRef } from "react";
import { registerFeedbackAnchor } from "./feedbackAnchors";

export function useFeedbackAnchor(id: string) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerFeedbackAnchor(id, ref.current);
    return () => registerFeedbackAnchor(id, null);
  }, [id]);

  return ref;
}
