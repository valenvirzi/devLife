import { ArrowBigUpDash } from "lucide-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  FEEDBACK_ANCHORS,
  registerFeedbackAnchor,
} from "../../feedback/feedbackAnchors";
import { useReducedMotion } from "../motion/useReducedMotion";

interface PendingUpgradeBadgeProps {
  count: number;
  onOpen: () => void;
}

/**
 * Pending perk upgrades (GDD 06): a calm periodic shimmer rather than a pulse.
 * The shimmer is left off when motion is reduced.
 */
export default function PendingUpgradeBadge({ count, onOpen }: PendingUpgradeBadgeProps) {
  const { t } = useTranslation(["perks"]);
  const reduceMotion = useReducedMotion();
  // The badge is conditional, so register it by callback ref: the anchor
  // appears with the badge and goes away with it.
  const registerAnchor = useCallback(
    (element: HTMLElement | null) =>
      registerFeedbackAnchor(FEEDBACK_ANCHORS.perkBadge, element),
    [],
  );

  return (
    <button
      type="button"
      ref={registerAnchor}
      onClick={onOpen}
      aria-label={t("perks:header.claimUpgradeAria", { count })}
      title={t("perks:header.claimUpgradeTooltip")}
      className={`bg-xp/15 border-xp text-xp hover:bg-xp/15 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold transition-transform active:scale-95 ${
        reduceMotion ? "" : "ui-shimmer"
      }`}
    >
      <ArrowBigUpDash className="h-4 w-4 shrink-0" />
      <span>{count}</span>
    </button>
  );
}
