import { useReducedMotion as useMotionReducedMotion } from "motion/react";
import { useGameStore } from "../../store/useGameStore";

export function useReducedMotion(): boolean {
  const systemReduceMotion = useMotionReducedMotion();
  const settingReduceMotion = useGameStore(
    (state) => state.settings.reduceMotion,
  );

  return Boolean(systemReduceMotion || settingReduceMotion);
}
