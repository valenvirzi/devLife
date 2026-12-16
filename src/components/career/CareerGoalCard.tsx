import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Infinity as InfinityIcon,
  Layers,
  Target,
  Wallet,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  BANKRUPTCY_DEBT_WEEKS_LIMIT,
  BURNOUT_ZERO_FOCUS_LIMIT,
  CAREER_HORIZON_WEEKS,
  FINANCIAL_FREEDOM_TARGET_MONEY,
  POLYGLOT_TARGET_SKILL,
  estimateGoalWeeksRemaining,
  evaluateCareerGoalProgress,
  getCareerGoalById,
  getCareerGoalMilestone,
} from "../../gameEngine/careerLifecycle";
import type { CareerGoalId } from "../../gameEngine/interfaces/CareerGoal";
import { useGameStore } from "../../store/useGameStore";
import { runModifiers } from "../../gameEngine/runSetup";
import ProgressBar from "../ProgressBar";

function getGoalIcon(goalId: CareerGoalId) {
  switch (goalId) {
    case "climb_to_lead":
      return <Crown className="text-accent h-4 w-4 shrink-0" />;
    case "financial_freedom":
      return <Wallet className="text-money h-4 w-4 shrink-0" />;
    case "full_stack_polyglot":
      return <Layers className="text-xp h-4 w-4 shrink-0" />;
  }
}

function formatMoney(amount: number): string {
  return Math.abs(amount).toLocaleString();
}

const CareerGoalCard = () => {
  const { t } = useTranslation(["common", "career"]);
  const state = useGameStore();
  const {
    careerGoalId,
    currentWeek,
    isEndlessMode,
    consecutiveZeroFocusWeeks,
    consecutiveDebtWeeks,
  } = state;

  const goalDef = getCareerGoalById(careerGoalId);
  const progress = evaluateCareerGoalProgress(state);
  const milestone = getCareerGoalMilestone(state);
  const weeksRemaining = estimateGoalWeeksRemaining(state);

  const renderMilestone = () => {
    if (!milestone) return null;
    if (milestone.kind === "seniority") {
      return t("career:goalCard.nextSeniority", {
        next: t(`career:seniorities.${milestone.nextSeniority}`, {
          defaultValue: milestone.nextSeniority,
        }),
      });
    }
    if (milestone.kind === "money") {
      return t("career:goalCard.nextMoney", {
        amount: milestone.amount.toLocaleString(),
      });
    }
    return t("career:goalCard.nextPolyglot", {
      track: t(
        milestone.track === "frontEnd"
          ? "career:goalCard.trackFrontEnd"
          : "career:goalCard.trackBackEnd",
      ),
      target: milestone.target,
    });
  };

  const renderGoalProgressDetail = () => {
    if (progress.goalId === "climb_to_lead") {
      const seniorityKey = progress.currentSeniority ?? "Unemployed";
      return t("career:goalCard.seniorityProgress", {
        current: t(`career:seniorities.${seniorityKey}`, {
          defaultValue: seniorityKey,
        }),
      });
    }

    if (progress.goalId === "financial_freedom") {
      const formattedCurrent =
        progress.currentValue < 0
          ? `-${formatMoney(progress.currentValue)}`
          : formatMoney(progress.currentValue);
      return t("career:goalCard.moneyProgress", {
        current: formattedCurrent,
        target: FINANCIAL_FREEDOM_TARGET_MONEY.toLocaleString(),
      });
    }

    return t("career:goalCard.polyglotProgress", {
      frontEnd: progress.frontEndSkill ?? 0,
      backEnd: progress.backEndSkill ?? 0,
      target: POLYGLOT_TARGET_SKILL,
    });
  };

  return (
    <section className="ui-card flex flex-col gap-2.5 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Target className="text-text-muted h-3.5 w-3.5 shrink-0" />
          <h2 className="text-text-muted text-xs font-semibold tracking-wider uppercase">
            {t("career:goalCard.title")}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {isEndlessMode && (
            <span className="bg-secondary/15 text-secondary border-secondary/40 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold">
              <InfinityIcon className="h-3 w-3" />
              {t("career:goalCard.endlessBadge")}
            </span>
          )}
          {progress.isAchieved && (
            <span className="bg-success/15 text-success border-success/40 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold">
              <CheckCircle2 className="h-3 w-3" />
              {t("career:goalCard.achievedBadge")}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {getGoalIcon(careerGoalId)}
            <span className="text-text text-sm font-bold">
              {t(goalDef.titleKey)}
            </span>
          </div>
          <span className="text-accent text-xs font-bold">
            {progress.progressPercent}%
          </span>
        </div>

        <ProgressBar
          color={progress.isAchieved ? "bg-success" : "bg-accent"}
          height="h-2.5"
          current={progress.progressPercent}
          max={100}
        />

        <div className="text-text-muted flex flex-wrap items-center justify-between gap-1 text-xs">
          <span>{renderGoalProgressDetail()}</span>
          <span>
            {t("career:goalCard.horizonProgress", {
              current: currentWeek,
              max: CAREER_HORIZON_WEEKS,
            })}
          </span>
        </div>
      </div>

      {!progress.isAchieved && (
        <div className="text-text-muted flex flex-wrap items-center justify-between gap-1 text-xs">
          <span className="text-text font-semibold">{renderMilestone()}</span>
          <span>
            {weeksRemaining === null
              ? t("career:goalCard.paceUnknown")
              : t("career:goalCard.pace", {
                  week: currentWeek + weeksRemaining,
                })}
          </span>
        </div>
      )}

      {(consecutiveZeroFocusWeeks > 0 || consecutiveDebtWeeks > 0) && (
        <div className="flex flex-wrap gap-2 pt-0.5">
          {consecutiveZeroFocusWeeks > 0 && (
            <div className="border-error/60 bg-error/15 text-error inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>
                {t("career:goalCard.burnoutRisk", {
                  streak: consecutiveZeroFocusWeeks,
                  limit: BURNOUT_ZERO_FOCUS_LIMIT,
                })}
              </span>
            </div>
          )}
          {consecutiveDebtWeeks > 0 && (
            <div className="border-warning/60 bg-warning/15 text-warning inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>
                {t("career:goalCard.debtWarning", {
                  weeks: consecutiveDebtWeeks,
                  limit: runModifiers(state).bankruptcyGraceWeeks ?? BANKRUPTCY_DEBT_WEEKS_LIMIT,
                })}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default CareerGoalCard;
