import { motion } from "motion/react";
import { useReducedMotion } from "../motion/useReducedMotion";

/** Theme colour tokens (ADR-0004), so confetti follows whichever theme is active. */
const CONFETTI_COLORS = [
  "var(--color-primary)",
  "var(--color-accent)",
  "var(--color-warning)",
  "var(--color-success)",
  "var(--color-xp)",
  "var(--color-secondary)",
];

const PIECE_COUNT = 36;
const FALL_PX = 460;

/**
 * A stable pseudo-random value in [0, 1) for piece `index`. Deterministic, so
 * a render never reshuffles the confetti.
 */
function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * Themed confetti for hired, promoted and finale moments (GDD 05 · reward
 * ladder). Parent must be `relative`. It renders nothing under reduced motion.
 */
export function Confetti({ count = PIECE_COUNT }: { count?: number }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: count }, (_, index) => {
        const drift = (seeded(index, 2) - 0.5) * 120;
        const spin = (seeded(index, 3) > 0.5 ? 1 : -1) * (360 + seeded(index, 4) * 540);
        return (
          <motion.span
            key={index}
            className="absolute top-0 block h-2 w-1.5 rounded-sm"
            style={{
              left: `${seeded(index, 1) * 100}%`,
              backgroundColor: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
            }}
            initial={{ y: -24, x: 0, rotate: 0, opacity: 1 }}
            animate={{ y: FALL_PX, x: drift, rotate: spin, opacity: [1, 1, 0] }}
            transition={{
              duration: 1.6 + seeded(index, 5) * 0.9,
              delay: seeded(index, 6) * 0.35,
              ease: "easeIn",
            }}
          />
        );
      })}
    </div>
  );
}
