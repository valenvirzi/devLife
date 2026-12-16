import { motion } from "motion/react";
import { Briefcase, Palette, Trophy, TrendingUp, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { RevealIcon } from "../../feedback/celebrationMap";
import {
  useCelebrationStore,
  type QueuedReveal,
} from "../../feedback/celebrationStore";
import { useGameStore } from "../../store/useGameStore";
import { Modal } from "../modals";
import { useReducedMotion } from "../motion/useReducedMotion";
import { Confetti } from "./Confetti";

const ICON: Record<RevealIcon, LucideIcon> = {
  hired: Briefcase,
  promoted: TrendingUp,
  theme: Palette,
  achievement: Trophy,
};

/** Stage 1 (icon pop) lands after the title has settled. */
const ICON_STAGE_MS = 160;
/** Stage 2 (details and actions) lands after the icon has popped. */
const DETAILS_STAGE_MS = 420;
const FADE = { duration: 0.2, ease: "easeOut" } as const;

/**
 * The reusable Tier 3 reveal (GDD 05 · reward ladder). It shows the head of the
 * reveal queue: a staged title, icon pop and details, then the actions. Any
 * click during the stages skips to the end; Escape or the close button dismisses.
 * It waits while a Career Scorecard is open, so the finale comes first.
 */
export default function RevealOverlay() {
  const current = useCelebrationStore((state) => state.reveals[0]);
  const dismissReveal = useCelebrationStore((state) => state.dismissReveal);
  const hasScorecard = useGameStore((state) => state.activeScorecard !== null);

  if (!current || hasScorecard) return null;

  return (
    <RevealCard
      key={current.id}
      reveal={current}
      onDismiss={() => dismissReveal(current.id)}
    />
  );
}

function RevealCard({
  reveal,
  onDismiss,
}: {
  reveal: QueuedReveal;
  onDismiss: () => void;
}) {
  const { t } = useTranslation("common");
  const reduceMotion = useReducedMotion();
  // 0: title only · 1: icon popped · 2: details and actions shown.
  // Reduced motion starts fully shown, so nothing moves and only fades remain.
  const [stage, setStage] = useState<0 | 1 | 2>(reduceMotion ? 2 : 0);

  useEffect(() => {
    if (stage === 2) return;
    const timer = window.setTimeout(
      () => setStage(stage === 0 ? 1 : 2),
      stage === 0 ? ICON_STAGE_MS : DETAILS_STAGE_MS - ICON_STAGE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [stage]);

  const Icon = ICON[reveal.icon];
  const iconShown = stage >= 1;
  const detailsShown = stage >= 2;
  const hiddenScale = reduceMotion ? 1 : 0.4;

  return (
    <Modal isOpen onClose={onDismiss} title={reveal.title} size="sm">
      <div
        className="relative flex flex-col items-center gap-4 text-center"
        onClick={() => setStage(2)}
      >
        {reveal.confetti && iconShown && <Confetti />}

        <motion.div
          aria-hidden="true"
          className="bg-primary/15 text-primary border-primary/50 flex h-20 w-20 items-center justify-center rounded-full border-2"
          initial={{ opacity: 0, scale: hiddenScale }}
          animate={
            iconShown
              ? { opacity: 1, scale: 1 }
              : { opacity: 0, scale: hiddenScale }
          }
          transition={
            reduceMotion
              ? FADE
              : { type: "spring", stiffness: 420, damping: 16 }
          }
        >
          <Icon className="h-10 w-10" />
        </motion.div>

        <motion.div
          className="flex flex-col gap-2"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
          animate={
            detailsShown ? { opacity: 1, y: 0 } : { opacity: 0, y: reduceMotion ? 0 : 6 }
          }
          transition={FADE}
        >
          {reveal.details.map((line) => (
            <p key={line} className="text-text-muted text-sm text-pretty">
              {line}
            </p>
          ))}
        </motion.div>

        {detailsShown ? (
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            {reveal.actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => {
                  action.onClick();
                  onDismiss();
                }}
                className={`flex flex-1 cursor-pointer items-center justify-center px-4 py-2.5 text-sm font-bold ${
                  action.variant === "primary"
                    ? "ui-button-primary"
                    : "ui-button-secondary"
                }`}
              >
                {action.label}
              </button>
            ))}
          </div>
        ) : (
          <p aria-hidden="true" className="text-text-muted text-xs">
            {t("reveal.tapToSkip")}
          </p>
        )}
      </div>
    </Modal>
  );
}
