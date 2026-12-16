import { motion } from "motion/react";
import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getFeedbackAnchor } from "../../feedback/feedbackAnchors";
import {
  useCelebrationStore,
  type QueuedBurst,
  type QueuedFlight,
} from "../../feedback/celebrationStore";
import { useReducedMotion } from "../motion/useReducedMotion";

/** GDD 05 · Tier 2: the XP readout bursts with a ring of particles. */
const PARTICLE_COUNT = 14;
const BURST_S = 0.6;
const FLIGHT_S = 0.52;
const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * Fixed, pointer-free layer for banner bursts and flights. It sits in the
 * root so a flight outlives the modal that started it, and it never changes
 * page layout. Anchors are read once before paint.
 */
export default function CelebrationLayer() {
  const bursts = useCelebrationStore((state) => state.bursts);
  const flights = useCelebrationStore((state) => state.flights);
  if (bursts.length === 0 && flights.length === 0) return null;

  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {bursts.map((burst) => (
        <BurstItem key={burst.id} burst={burst} />
      ))}
      {flights.map((flight) => (
        <FlightItem key={flight.id} flight={flight} />
      ))}
    </div>,
    document.body,
  );
}

function BurstItem({ burst }: { burst: QueuedBurst }) {
  const reduceMotion = useReducedMotion();
  const removeBurst = useCelebrationStore((state) => state.removeBurst);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const anchor = getFeedbackAnchor(burst.anchor);
    if (!anchor) {
      removeBurst(burst.id);
      return;
    }
    const rect = anchor.getBoundingClientRect();
    setPoint({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  }, [burst.anchor, burst.id, removeBurst]);

  if (!point) return null;

  // Reduced motion: one soft halo that fades, with no particles moving.
  if (reduceMotion) {
    return (
      <motion.span
        className="bg-xp/30 absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: point.x, top: point.y }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ duration: BURST_S, ease: "linear" }}
        onAnimationComplete={() => removeBurst(burst.id)}
      />
    );
  }

  return (
    <div className="absolute" style={{ left: point.x, top: point.y }}>
      {Array.from({ length: PARTICLE_COUNT }, (_, index) => {
        const angle = (index / PARTICLE_COUNT) * Math.PI * 2 + seeded(index, 1) * 0.3;
        const distance = 36 + seeded(index, 2) * 28;
        const isLast = index === PARTICLE_COUNT - 1;
        return (
          <motion.span
            key={index}
            className="bg-xp absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: Math.cos(angle) * distance,
              y: Math.sin(angle) * distance,
              opacity: [1, 1, 0],
              scale: [1, 1, 0.4],
            }}
            transition={{ duration: BURST_S, ease: EASE_OUT }}
            onAnimationComplete={isLast ? () => removeBurst(burst.id) : undefined}
          />
        );
      })}
    </div>
  );
}

function FlightItem({ flight }: { flight: QueuedFlight }) {
  const reduceMotion = useReducedMotion();
  const removeFlight = useCelebrationStore((state) => state.removeFlight);
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const target = getFeedbackAnchor(flight.anchor);
    if (!target) {
      removeFlight(flight.id);
      return;
    }
    const rect = target.getBoundingClientRect();
    setOffset({
      x: rect.left + rect.width / 2 - flight.from.x,
      y: rect.top + rect.height / 2 - flight.from.y,
    });
  }, [flight.anchor, flight.from.x, flight.from.y, flight.id, removeFlight]);

  if (!offset) return null;

  return (
    <motion.div
      className="absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: flight.from.x, top: flight.from.y }}
      initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
      animate={
        reduceMotion
          ? { opacity: [1, 0] }
          : { x: offset.x, y: offset.y, scale: 0.35, opacity: [1, 1, 0] }
      }
      transition={{
        duration: reduceMotion ? 0.2 : FLIGHT_S,
        ease: reduceMotion ? "linear" : EASE_OUT,
      }}
      onAnimationComplete={() => removeFlight(flight.id)}
    >
      <span className="ui-surface text-xp border-xp/60 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap">
        {flight.label}
      </span>
    </motion.div>
  );
}
