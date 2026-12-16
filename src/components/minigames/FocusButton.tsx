import { useState } from "react";
import { Brain, Flame, Gamepad2, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import {
  getFocusedSessionAvailability,
  getStreakBonus,
  getStreakHeatTier,
  type MinigameContext,
} from "../../gameEngine/minigames/focusedSession";
import { getEligibleDraws } from "../../gameEngine/minigames/pool";
import { MINIGAME_DEFINITIONS } from "../../gameEngine/minigames/registry";
import { useGameStore } from "../../store/useGameStore";
import { Pressable } from "../motion/Pressable";
import { useReducedMotion } from "../motion/useReducedMotion";
import FocusedSessionHost from "./FocusedSessionHost";

interface FocusButtonProps {
  context: MinigameContext;
}

const HEAT_CLASS = ["text-text-muted", "text-warning", "text-error", "text-error"] as const;

/**
 * Focus button for a Job Task / Final Project card (GDD 03). Hidden when
 * minigames are off or none can be drawn; otherwise disabled-with-reason.
 */
const FocusButton = ({ context }: FocusButtonProps) => {
  const { t } = useTranslation("minigames");
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const player = useGameStore((s) => s.player);
  const currentJob = useGameStore((s) => s.currentJob);
  const currentJobTask = useGameStore((s) => s.currentJobTask);
  const currentCourse = useGameStore((s) => s.currentCourse);
  const currentCourseFinalProject = useGameStore((s) => s.currentCourseFinalProject);
  const minigamesEnabled = useGameStore((s) => s.settings.minigamesEnabled);
  const unlockedVariants = useGameStore((s) => s.unlockedMinigameVariants);
  const focusStreak = useGameStore((s) => s.focusStreak);

  const hasPool =
    getEligibleDraws({
      pool: context,
      definitions: MINIGAME_DEFINITIONS,
      unlockedVariants,
      includeDevOnly: import.meta.env.DEV,
    }).length > 0;
  if (!minigamesEnabled || !hasPool) return null;

  const availability = getFocusedSessionAvailability(
    { player, currentJob, currentJobTask, currentCourse, currentCourseFinalProject },
    context,
    minigamesEnabled,
  );
  const reason =
    availability.reason === "notEnoughEnergy"
      ? t("reason.notEnoughEnergy", { cost: availability.energyCost })
      : availability.reason === "notEnoughFocus"
        ? t("reason.notEnoughFocus", { cost: availability.focusCost })
        : null;
  if (!availability.available && !reason) return null;

  const heat = getStreakHeatTier(focusStreak);

  return (
    <div className="flex items-center gap-2">
      <Pressable
        type="button"
        className={`ui-button-secondary flex min-w-0 flex-1 items-center justify-center gap-2 p-2 text-sm font-bold ${availability.available ? "cursor-pointer border-accent text-accent" : ""}`}
        disabled={!availability.available}
        title={reason ?? t("focusHint")}
        onClick={() => setOpen(true)}
      >
        <Gamepad2 className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
        <span className="truncate">{reason ?? t("focusButton")}</span>
        {availability.available && (
          <span className="flex items-center gap-0.5 font-medium" aria-label={t("focusCost", { energy: availability.energyCost, focus: availability.focusCost })}>
            <Zap className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            {availability.energyCost}
            <span aria-hidden="true">+</span>
            <Brain className="h-3.5 w-3.5 text-focus-stat" aria-hidden="true" />
            {availability.focusCost}
          </span>
        )}
      </Pressable>
      {focusStreak > 0 && (
        <motion.span
          key={heat}
          title={t("streakTitle", {
            count: focusStreak,
            bonus: Math.round(getStreakBonus(focusStreak) * 100),
          })}
          aria-label={t("streak", { count: focusStreak })}
          className={`bg-surface border-border flex h-10 shrink-0 items-center gap-1 rounded-sm border px-2 font-mono text-sm font-bold ${HEAT_CLASS[heat]}`}
          animate={
            reduceMotion || heat === 0
              ? undefined
              : { scale: [1, 1 + heat * 0.04, 1] }
          }
          transition={{ duration: 1.4 / heat, repeat: Infinity, ease: "easeInOut" }}
        >
          <Flame className="h-4 w-4" aria-hidden="true" />
          {focusStreak}
        </motion.span>
      )}
      {open && <FocusedSessionHost context={context} onClose={() => setOpen(false)} />}
    </div>
  );
};

export default FocusButton;
