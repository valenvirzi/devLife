import { motion, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";
import { useReducedMotion } from "./useReducedMotion";

interface PressableProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children?: ReactNode;
  /**
   * Bump this number to flash a one-shot highlight, e.g. after the action
   * succeeded. Leave it at 0 (the default) for no highlight.
   */
  pulseKey?: number;
}

/** Press scales to 0.97; release springs back (GDD 05 · buttons). */
const PRESS_SPRING = { type: "spring", stiffness: 500, damping: 28 } as const;
/** The success highlight is brief: long enough to see, short enough not to linger. */
const PULSE_SECONDS = 0.12;

export function Pressable({
  children,
  whileTap,
  pulseKey = 0,
  className,
  ...props
}: PressableProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.button
      {...props}
      className={`relative ${className ?? ""}`}
      whileTap={reduceMotion ? undefined : (whileTap ?? { scale: 0.97 })}
      transition={PRESS_SPRING}
    >
      {children}
      {pulseKey > 0 && !reduceMotion && (
        <motion.span
          key={pulseKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-white/40"
          style={{ borderRadius: "inherit" }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: PULSE_SECONDS, ease: "linear" }}
        />
      )}
    </motion.button>
  );
}
