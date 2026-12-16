import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./motion/useReducedMotion";

interface ProgressBarProps {
  current: number;
  max: number;
  color: string;
  height?: string;
  isComplete?: boolean;
  /** Jump to the new width with no tween or flash (fast advance). */
  instant?: boolean;
}

function ProgressBar({
  current,
  max,
  color,
  height = "h-3",
  isComplete = false,
  instant = false,
}: ProgressBarProps) {
  const percentage = Math.min(100, Math.max(0, (current / max) * 100));
  const reduceMotion = useReducedMotion() || instant;
  const previousPercentage = useRef(percentage);
  const [lossGhost, setLossGhost] = useState<number | null>(null);
  const [gainFlash, setGainFlash] = useState(false);

  useEffect(() => {
    const previous = previousPercentage.current;
    if (!reduceMotion && percentage > previous) {
      setGainFlash(true);
    } else if (!reduceMotion && percentage < previous) {
      setLossGhost(previous);
    }
    previousPercentage.current = percentage;
  }, [percentage, reduceMotion]);

  useEffect(() => {
    if (!gainFlash) return;
    const timeout = window.setTimeout(() => setGainFlash(false), 360);
    return () => window.clearTimeout(timeout);
  }, [gainFlash]);

  useEffect(() => {
    if (lossGhost === null) return;
    const timeout = window.setTimeout(() => setLossGhost(null), 360);
    return () => window.clearTimeout(timeout);
  }, [lossGhost]);

  return (
    <div className={`ui-progress-track relative overflow-hidden ${height}`}>
        {/* Background Pattern (Optional 'Stripes' for flavor) */}
        <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,var(--color-text)_25%,var(--color-text)_50%,transparent_50%,transparent_75%,var(--color-text)_75%,var(--color-text))] bg-[length:20px_20px] opacity-[0.07]" />

        {lossGhost !== null && (
          <motion.div
            aria-hidden="true"
            className="absolute inset-y-0 right-auto left-0 bg-error/45"
            initial={reduceMotion ? false : { width: `${lossGhost}%`, opacity: 0.45 }}
            animate={
              reduceMotion
                ? { width: `${percentage}%`, opacity: 0 }
                : { width: `${percentage}%`, opacity: [0.45, 0.45, 0] }
            }
            transition={{ duration: reduceMotion ? 0 : 0.36, ease: "linear" }}
          />
        )}

        {/* Fill Bar */}
        <motion.div
          className={`h-full ${isComplete ? "bg-success" : color} relative transition-all duration-300 ease-out`}
          initial={false}
          animate={{ width: `${percentage}%` }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.36, ease: [0.2, 0.8, 0.2, 1] }
          }
        >
          {/* Inner Glow / Highlight */}
          <div className="absolute top-0 right-0 left-0 h-[1px] bg-white/30" />

          {/* Leading Edge Glow */}
          <div className="absolute top-0 right-0 bottom-0 w-2 bg-white/20 blur-[2px]" />

          {gainFlash && (
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 bg-white/45"
              initial={{ opacity: 0.75 }}
              animate={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.36 }}
            />
          )}
        </motion.div>
    </div>
  );
}

export default ProgressBar;
