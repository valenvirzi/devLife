import { motion } from "motion/react";
import { useReducedMotion } from "../../motion/useReducedMotion";

/** Tiny rules-screen preview for Word Rain. */
const WordRainDemo = () => {
  const reduceMotion = useReducedMotion();

  return (
    <div
      className="ui-card border-border bg-surface relative flex h-24 w-full items-center justify-around overflow-hidden border px-4 font-mono text-xs font-bold"
      aria-hidden="true"
    >
      <motion.span
        className="border-primary bg-primary/15 rounded border px-2 py-1"
        animate={reduceMotion ? undefined : { y: [-12, 16, -12] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="text-primary underline">us</span>eState
      </motion.span>
      <motion.span
        className="border-border bg-background rounded border px-2 py-1"
        animate={reduceMotion ? undefined : { y: [10, -14, 10] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        async
      </motion.span>
      <motion.span
        className="border-border bg-background rounded border px-2 py-1"
        animate={reduceMotion ? undefined : { y: [-6, 18, -6] }}
        transition={{ duration: 3.0, repeat: Infinity, ease: "easeInOut" }}
      >
        SELECT
      </motion.span>
    </div>
  );
};

export default WordRainDemo;
