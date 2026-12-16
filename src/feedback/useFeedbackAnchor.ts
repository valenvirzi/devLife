import { useCallback, useEffect, useRef } from "react";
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

/**
 * Callback-ref form of the same registration, for an anchor that sits on an
 * element which is swapped in and out of the tree (for example the full and
 * compact header). The ref is detached and attached with the element, so the
 * anchor follows whichever element is mounted. Do not mix the two forms for one id.
 */
export function useFeedbackAnchorRef<T extends HTMLElement = HTMLElement>(id: string) {
  return useCallback(
    (element: T | null) => registerFeedbackAnchor(id, element),
    [id],
  );
}
