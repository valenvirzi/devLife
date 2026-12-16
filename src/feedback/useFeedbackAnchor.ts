import { useEffect, useRef } from "react";
import { registerFeedbackAnchor } from "./feedbackAnchors";

/** Registers the element a ref is attached to as the floater anchor `id`. */
export function useFeedbackAnchor<T extends HTMLElement = HTMLElement>(id: string) {
  const ref = useRef<T>(null);

  useEffect(() => {
    registerFeedbackAnchor(id, ref.current);
    return () => registerFeedbackAnchor(id, null);
  }, [id]);

  return ref;
}
