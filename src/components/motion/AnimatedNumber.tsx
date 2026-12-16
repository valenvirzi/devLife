import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

interface AnimatedNumberProps {
  value: number;
  formatter?: (value: number) => string;
  className?: string;
}

export function AnimatedNumber({
  value,
  formatter = (number) => String(Math.round(number)),
  className,
}: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const previousValue = useRef(value);

  useEffect(() => {
    if (reduceMotion) {
      previousValue.current = value;
      setDisplayValue(value);
      return;
    }

    const controls = animate(previousValue.current, value, {
      duration: 0.6,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (latest) => setDisplayValue(latest),
    });
    previousValue.current = value;

    return () => controls.stop();
  }, [reduceMotion, value]);

  return <span className={className}>{formatter(displayValue)}</span>;
}
