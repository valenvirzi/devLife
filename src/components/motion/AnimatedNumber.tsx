import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

interface AnimatedNumberProps {
  value: number;
  formatter?: (value: number) => string;
  className?: string;
  /** Jump straight to the value (fast advance). */
  instant?: boolean;
}

/** GDD 05: numbers count to their new value in at most 600 ms. */
const COUNT_SECONDS = 0.6;

export function AnimatedNumber({
  value,
  formatter = (number) => String(Math.round(number)),
  className,
  instant = false,
}: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion() || instant;
  const [displayValue, setDisplayValue] = useState(value);
  // The value on screen right now. A new target starts from here, so an
  // interrupted count continues smoothly instead of jumping.
  const shownValue = useRef(value);

  useEffect(() => {
    if (reduceMotion || shownValue.current === value) {
      shownValue.current = value;
      setDisplayValue(value);
      return;
    }

    const controls = animate(shownValue.current, value, {
      duration: COUNT_SECONDS,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (latest) => {
        shownValue.current = latest;
        setDisplayValue(latest);
      },
    });

    return () => controls.stop();
  }, [reduceMotion, value]);

  return <span className={className}>{formatter(displayValue)}</span>;
}
