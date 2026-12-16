import { useCallback, useState } from "react";

/**
 * A counter for `Pressable`'s `pulseKey`. Call the returned `pulse` after an
 * action succeeds to flash that button once.
 */
export function useSuccessPulse(): [number, () => void] {
  const [pulseKey, setPulseKey] = useState(0);
  const pulse = useCallback(() => setPulseKey((key) => key + 1), []);
  return [pulseKey, pulse];
}
