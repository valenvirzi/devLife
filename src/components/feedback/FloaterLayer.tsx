import { motion } from "motion/react";
import {
  ArrowBigUpDash,
  Brain,
  Coins,
  TrendingUp,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getFeedbackAnchor } from "../../feedback/feedbackAnchors";
import type { FloaterIcon } from "../../feedback/floaterMap";
import {
  FLOATER_DURATION_MS,
  useFloaterStore,
  type Floater,
} from "../../feedback/floaterStore";
import { useReducedMotion } from "../motion/useReducedMotion";

const ICON: Record<FloaterIcon, { Icon: LucideIcon; className: string }> = {
  energy: { Icon: Zap, className: "text-energy-stat" },
  focus: { Icon: Brain, className: "text-focus-stat" },
  money: { Icon: Coins, className: "text-money" },
  xp: { Icon: ArrowBigUpDash, className: "text-xp" },
  progress: { Icon: TrendingUp, className: "text-primary" },
};

/** GDD 05: floaters rise 24 px and fade. */
const RISE_PX = 24;
const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;
const DURATION_S = FLOATER_DURATION_MS / 1000;

/**
 * Floating deltas ("+12", "−$340", "CRIT ×2") drawn over their anchors. The layer
 * is a fixed, pointer-free portal, so it never shifts page layout. Screen readers
 * get the numbers from the notification chips and the animated values instead.
 */
export default function FloaterLayer() {
  const floaters = useFloaterStore((state) => state.floaters);
  if (floaters.length === 0) return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {floaters.map((floater) => (
        <FloaterItem key={floater.id} floater={floater} />
      ))}
    </div>,
    document.body,
  );
}

function FloaterItem({ floater }: { floater: Floater }) {
  const reduceMotion = useReducedMotion();
  const removeFloater = useFloaterStore((state) => state.removeFloater);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const isStamp = floater.variant === "stamp";
  const delay = floater.delayMs / 1000;

  // Measure the anchor once, before paint. The floater is fixed-positioned, so
  // reading the rect never reflows the page.
  useLayoutEffect(() => {
    const anchor = getFeedbackAnchor(floater.anchor);
    if (!anchor) {
      removeFloater(floater.id);
      return;
    }
    const rect = anchor.getBoundingClientRect();
    setPoint({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  }, [floater.anchor, floater.id, removeFloater]);

  if (!point) return null;

  const iconStyle = floater.icon ? ICON[floater.icon] : null;
  const Icon = iconStyle?.Icon;
  const rise = reduceMotion ? 0 : -RISE_PX;
  // Stamps slam in and shake briefly; reduced motion keeps only the fade.
  const slam = isStamp && !reduceMotion;

  return (
    <motion.div
      className="absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: point.x, top: point.y }}
      initial={{ opacity: 0, scale: slam ? 1.5 : 1, x: 0, y: 0 }}
      animate={{
        opacity: [0, 1, 1, 0],
        scale: 1,
        x: slam ? [0, -3, 3, -2, 2, 0] : 0,
        y: rise,
      }}
      transition={{
        opacity: { duration: DURATION_S, delay, times: [0, 0.12, 0.6, 1], ease: "linear" },
        scale: { duration: 0.16, delay, ease: EASE_OUT },
        x: { duration: 0.3, delay, ease: "linear" },
        y: { duration: DURATION_S, delay, ease: EASE_OUT },
      }}
      onAnimationComplete={() => removeFloater(floater.id)}
    >
      <span
        className={`ui-surface inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-sm font-bold whitespace-nowrap tabular-nums ${
          isStamp
            ? "border-warning text-warning font-black tracking-wider"
            : (iconStyle?.className ?? "text-text")
        }`}
      >
        {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
        {floater.text}
      </span>
    </motion.div>
  );
}
