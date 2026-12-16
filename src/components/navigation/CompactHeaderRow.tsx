import { Brain, Settings2, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import ProgressBar from "../ProgressBar";
import ToggleIndexLink from "./ToggleIndexLink";
import PendingUpgradeBadge from "./PendingUpgradeBadge";
import WeekNumber from "../week/WeekNumber";
import { AnimatedNumber } from "../motion/AnimatedNumber";
import {
  useFeedbackAnchor,
  useFeedbackAnchorRef,
} from "../../feedback/useFeedbackAnchor";
import { FEEDBACK_ANCHORS } from "../../feedback/feedbackAnchors";
import { formatCash, levelRingPercent } from "./headerBehavior";

interface CompactHeaderRowProps {
  level: number;
  currentXp: number;
  xpForNextLevel: number;
  money: number;
  week: number;
  energy: { current: number; max: number };
  focus: { current: number; max: number };
  pendingUpgrades: number;
  instant: boolean;
  onSettingsTap: () => boolean;
  onOpenPerks: () => void;
}

/**
 * The header at 48 px scroll (GDD 06 · Header & navigation): one row with the
 * settings gear, a level ring, cash, week, mini Energy and Focus bars. It is
 * at most 72 px tall at 375 px, and every value keeps its floater anchor.
 */
export default function CompactHeaderRow({
  level,
  currentXp,
  xpForNextLevel,
  money,
  week,
  energy,
  focus,
  pendingUpgrades,
  instant,
  onSettingsTap,
  onOpenPerks,
}: CompactHeaderRowProps) {
  const { t } = useTranslation();
  const xpAnchorRef = useFeedbackAnchorRef<HTMLDivElement>(FEEDBACK_ANCHORS.xp);
  const moneyAnchorRef = useFeedbackAnchorRef<HTMLDivElement>(FEEDBACK_ANCHORS.money);
  const ringPercent = levelRingPercent(currentXp, xpForNextLevel);

  return (
    <div className="flex items-center gap-2 px-4 py-2">
      <ToggleIndexLink
        pathTo="/settings"
        className="shrink-0 self-center"
        ariaLabel={t("settings.settings")}
        onTap={onSettingsTap}
      >
        <Settings2 className="h-5 w-5" />
      </ToggleIndexLink>
      <div
        ref={xpAnchorRef}
        role="img"
        aria-label={t("common.header.levelAria", {
          level,
          xp: currentXp,
          needed: xpForNextLevel,
        })}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
        style={{
          background: `conic-gradient(var(--color-xp) ${ringPercent}%, var(--progress-track-bg) 0)`,
        }}
      >
        <span className="bg-surface text-xp grid h-7 w-7 place-items-center rounded-full text-xs font-bold">
          {level}
        </span>
      </div>
      <div
        ref={moneyAnchorRef}
        className={`shrink-0 text-base font-bold ${
          money < 0 ? "text-error" : "text-money"
        }`}
      >
        <AnimatedNumber value={money} instant={instant} formatter={formatCash} />
      </div>
      <span className="text-text-muted shrink-0 text-xs font-medium whitespace-nowrap">
        {t("common.weekShort")} <WeekNumber value={week} instant={instant} />
      </span>
      {pendingUpgrades > 0 && (
        <PendingUpgradeBadge count={pendingUpgrades} onOpen={onOpenPerks} />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <CompactStatBar
          anchorId={FEEDBACK_ANCHORS.energy}
          label={t("common.header.energyAria", {
            current: energy.current,
            max: energy.max,
          })}
          icon={Zap}
          text="text-energy-stat"
          color="bg-energy-stat"
          current={energy.current}
          max={energy.max}
          instant={instant}
        />
        <CompactStatBar
          anchorId={FEEDBACK_ANCHORS.focus}
          label={t("common.header.focusAria", {
            current: focus.current,
            max: focus.max,
          })}
          icon={Brain}
          text="text-focus-stat"
          color="bg-focus-stat"
          current={focus.current}
          max={focus.max}
          instant={instant}
        />
      </div>
    </div>
  );
}

interface CompactStatBarProps {
  anchorId: string;
  label: string;
  icon: LucideIcon;
  text: string;
  color: string;
  current: number;
  max: number;
  instant: boolean;
}

function CompactStatBar({
  anchorId,
  label,
  icon: Icon,
  text,
  color,
  current,
  max,
  instant,
}: CompactStatBarProps) {
  const anchorRef = useFeedbackAnchor<HTMLDivElement>(anchorId);
  return (
    <div className="flex items-center gap-1.5">
      <Icon className={`h-3.5 w-3.5 shrink-0 ${text}`} aria-hidden="true" />
      <div
        ref={anchorRef}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={current}
        className="min-w-0 flex-1"
      >
        <ProgressBar
          color={color}
          height="h-2"
          current={current}
          max={max}
          instant={instant}
        />
      </div>
    </div>
  );
}
