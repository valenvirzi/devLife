import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "../motion/useReducedMotion";

interface WeekNumberProps {
  value: number;
  /** Show the new week without the flip (fast advance). */
  instant?: boolean;
}

/** GDD 05 · Week transition: the week number card-flips to its new value (200 ms). */
const FLIP_SECONDS = 0.2;
const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;

export default function WeekNumber({ value, instant = false }: WeekNumberProps) {
  const reduceMotion = useReducedMotion();
  // The first render (page load) does not flip; only later changes do.
  const hasMounted = useRef(false);
  useEffect(() => {
    hasMounted.current = true;
  }, []);

  if (reduceMotion || instant || !hasMounted.current) {
    return <span>{value}</span>;
  }

  return (
    <motion.span
      key={value}
      className="inline-block"
      style={{ transformPerspective: 300 }}
      initial={{ rotateX: -90, opacity: 0 }}
      animate={{ rotateX: 0, opacity: 1 }}
      transition={{ duration: FLIP_SECONDS, ease: EASE_OUT }}
    >
      {value}
    </motion.span>
  );
}
