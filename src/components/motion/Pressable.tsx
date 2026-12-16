import { motion, type HTMLMotionProps } from "motion/react";
import { useReducedMotion } from "./useReducedMotion";

export function Pressable({
  children,
  whileTap,
  ...props
}: HTMLMotionProps<"button">) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.button
      {...props}
      whileTap={reduceMotion ? undefined : (whileTap ?? { scale: 0.97 })}
      transition={{ duration: 0.12, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.button>
  );
}
