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
  /** Next-Week projected value, rendered as a forecast marker on the bar. */
  projected?: number;
  /** Renders a hatched danger overlay (e.g. Focus projected to hit 0). */
  dangerHatch?: boolean;
}

function ProgressBar({
  current,
  max,
  color,
  height = "h-3",
  isComplete = false,
  instant = false,
  projected,
  dangerHatch = false,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const percentage = Math.min(100, Math.max(0, (current / safeMax) * 100));
  const projectedPercentage =
    projected !== undefined
      ? Math.min(100, Math.max(0, (projected / safeMax) * 100))
      : null;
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

        {/* Next-Week forecast segment & marker (GDD 01 · The Week, GDD 06 · Header) */}
        {projectedPercentage !== null && projectedPercentage > percentage && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 bg-text/20"
            style={{
              left: `${percentage}%`,
              width: `${projectedPercentage - percentage}%`,
            }}
          />
        )}
        {projectedPercentage !== null && projectedPercentage < percentage && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 bg-error/35"
            style={{
              left: `${projectedPercentage}%`,
              width: `${percentage - projectedPercentage}%`,
            }}
          />
        )}
        {dangerHatch && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(-45deg,transparent,transparent_4px,var(--color-error)_4px,var(--color-error)_8px)] opacity-45"
          />
        )}
        {projectedPercentage !== null && projectedPercentage !== percentage && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 w-0.5 ${
              dangerHatch ? "bg-error" : "bg-text/80"
            }`}
            style={{
              left: `clamp(0px, calc(${projectedPercentage}% - 1px), calc(100% - 2px))`,
            }}
          />
        )}
    </div>
  );
}

export default ProgressBar;
