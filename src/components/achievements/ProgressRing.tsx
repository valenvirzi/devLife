import { Check, Lock, type LucideIcon } from "lucide-react";
import { useReducedMotion } from "../motion/useReducedMotion";

const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface ProgressRingProps {
  current: number;
  target: number;
  unlocked: boolean;
  icon?: LucideIcon;
  label: string;
}

/** Badge ring built from semantic tokens, so every theme recolours it. */
export default function ProgressRing({
  current,
  target,
  unlocked,
  icon: Icon,
  label,
}: ProgressRingProps) {
  const reduceMotion = useReducedMotion();
  const fraction = unlocked ? 1 : target > 0 ? Math.min(1, current / target) : 0;
  const Glyph = Icon ?? (unlocked ? Check : Lock);

  return (
    <div
      role="img"
      aria-label={label}
      className="relative flex h-14 w-14 shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r={RADIUS}
          fill="none"
          strokeWidth="4"
          className="stroke-border"
        />
        <circle
          cx="24"
          cy="24"
          r={RADIUS}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
          className={unlocked ? "stroke-success" : "stroke-primary"}
          style={
            reduceMotion
              ? undefined
              : { transition: "stroke-dashoffset var(--dur-slow) ease-out" }
          }
        />
      </svg>
      <Glyph
        aria-hidden="true"
        className={`h-5 w-5 ${unlocked ? "text-success" : "text-text-muted"}`}
      />
    </div>
  );
}
