import { useEffect, useState } from "react";
import { nextCompactHeader } from "./headerBehavior";

/** Whether the sticky header is collapsed to its one-row form (GDD 06). */
export function useCompactHeader(): boolean {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const update = () =>
      setCompact((wasCompact) => nextCompactHeader(wasCompact, window.scrollY));
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return compact;
}
