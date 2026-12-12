import {
  AlertOctagon,
  Award,
  Briefcase,
  CalendarClock,
  CheckSquare,
  DollarSign,
  GraduationCap,
  Infinity as InfinityIcon,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getCareerGoalById,
  isVictoryOutcome,
} from "../../gameEngine/careerLifecycle";
import type { CareerGrade } from "../../gameEngine/interfaces/CareerScorecard";
import { getPerkById } from "../../gameEngine/perks";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import { Modal } from "../modals";

function getGradeBadgeClasses(grade: CareerGrade): string {
  switch (grade) {
    case "S":
      return "border-warning bg-warning/20 text-warning";
    case "A":
      return "border-success bg-success/20 text-success";
    case "B":
      return "border-accent bg-accent/20 text-accent";
    case "C":
      return "border-xp bg-xp/20 text-xp";
    case "D":
      return "border-error bg-error/20 text-error";
  }
}

function formatCurrency(value: number): string {
  if (value < 0) return `-$${Math.abs(value).toLocaleString()}`;
  return `$${value.toLocaleString()}`;
}

function formatPerkIdFallback(perkId: string): string {
  return perkId
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const CareerScorecardModal = () => {
  const { t } = useTranslation(["common", "career", "perks", "errors"]);
  const activeScorecard = useGameStore((state) => state.activeScorecard);
  const continueEndlessMode = useGameStore(
    (state) => state.continueEndlessMode,
  );
  const enterCareerSetup = useGameStore((state) => state.enterCareerSetup);

  if (!activeScorecard) {
    return null;
  }

  const isVictory = isVictoryOutcome(activeScorecard.outcome);
  const goalDef = activeScorecard.careerGoalId
    ? getCareerGoalById(activeScorecard.careerGoalId)
    : null;

  const getTitle = () => {
    switch (activeScorecard.outcome) {
      case "goal_achieved":
        return t("career:scorecard.titleVictory");
      case "career_horizon":
        return t("career:scorecard.titleHorizon");
      case "burnout":
        return t("career:scorecard.titleBurnout");
      case "bankruptcy":
        return t("career:scorecard.titleBankruptcy");
    }
  };

  const getSubtitle = () => {
    switch (activeScorecard.outcome) {
      case "goal_achieved":
        return t("career:scorecard.subtitleGoalAchieved", {
          name: activeScorecard.playerName,
          goal: goalDef ? t(goalDef.titleKey) : "",
          weeks: activeScorecard.weeksPlayed,
        });
      case "career_horizon":
        return t("career:scorecard.subtitleCareerHorizon", {
          name: activeScorecard.playerName,
        });
      case "burnout":
        return t("career:scorecard.subtitleBurnout");
      case "bankruptcy":
        return t("career:scorecard.subtitleBankruptcy");
    }
  };

  const handleContinueEndless = () => {
    const result = continueEndlessMode();
    if (!result.success) {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
      return;
    }
    toast.success(t("career:scorecard.endlessToast"));
  };

  const handleStartNewCareer = () => {
    enterCareerSetup();
  };

  const perks = activeScorecard.acquiredPerks ?? [];
  const groupedPerks = Array.from(
    perks.reduce((counts, perkId) => {
      counts.set(perkId, (counts.get(perkId) ?? 0) + 1);
      return counts;
    }, new Map<string, number>()),
    ([perkId, stacks]) => {
      const perk = getPerkById(perkId);
      return {
        perkId,
        stacks,
        label: perk ? t(perk.nameKey) : formatPerkIdFallback(perkId),
      };
    },
  );

  return (
    <Modal
      isOpen={true}
      showCloseButton={false}
      closeOnBackdropClick={false}
      closeOnEscape={false}
      size="md"
      title={getTitle()}
    >
      <div className="flex flex-col gap-4">
        {/* Grade & Outcome Banner */}
        <div
          className={`flex items-center gap-3.5 rounded-lg border p-3.5 ${
            isVictory
              ? "border-success/50 bg-success/10"
              : "border-error/50 bg-error/10"
          }`}
        >
          <div
            className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg border-2 ${getGradeBadgeClasses(activeScorecard.grade)}`}
          >
            <span className="text-3xl leading-none font-black">
              {activeScorecard.grade}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
              {isVictory ? (
                <Trophy className="text-warning h-4 w-4 shrink-0" />
              ) : (
                <AlertOctagon className="text-error h-4 w-4 shrink-0" />
              )}
              <span>
                {t("career:scorecard.gradeLabel")}:{" "}
                {t(`career:scorecard.grades.${activeScorecard.grade}`)}
              </span>
            </div>
            <p className="text-text-muted text-xs leading-relaxed text-pretty">
              {getSubtitle()}
            </p>
          </div>
        </div>

        {/* Career Goal Tag */}
        {goalDef && (
          <div className="bg-background/60 border-border flex items-center justify-between rounded-md border px-3 py-2 text-xs">
            <span className="text-text-muted font-medium">
              {t("career:scorecard.metrics.careerGoal")}
            </span>
            <span className="text-accent font-bold">{t(goalDef.titleKey)}</span>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-background/60 border-border flex flex-col gap-0.5 rounded-md border p-2.5">
            <span className="text-text-muted flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.weeksPlayed")}
            </span>
            <span className="text-text text-sm font-bold">
              {activeScorecard.weeksPlayed}
            </span>
          </div>

          <div className="bg-background/60 border-border flex flex-col gap-0.5 rounded-md border p-2.5">
            <span className="text-text-muted flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.peakSeniority")}
            </span>
            <span className="text-text text-sm font-bold">
              {t(`career:seniorities.${activeScorecard.peakSeniority}`, {
                defaultValue: activeScorecard.peakSeniority,
              })}
            </span>
          </div>

          <div className="bg-background/60 border-border flex flex-col gap-0.5 rounded-md border p-2.5">
            <span className="text-text-muted flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.peakSalary")}
            </span>
            <span className="text-money text-sm font-bold">
              ${(activeScorecard.peakSalary ?? 0).toLocaleString()}/
              {t("common:common.weekShort")}
            </span>
          </div>

          <div className="bg-background/60 border-border flex flex-col gap-0.5 rounded-md border p-2.5">
            <span className="text-text-muted flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.netWorth")}
            </span>
            <span
              className={`text-sm font-bold ${
                activeScorecard.netWorth >= 0 ? "text-money" : "text-error"
              }`}
            >
              {formatCurrency(activeScorecard.netWorth)}
            </span>
          </div>

          <div className="bg-background/60 border-border flex flex-col gap-0.5 rounded-md border p-2.5">
            <span className="text-text-muted flex items-center gap-1">
              <Award className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.highestLevel")}
            </span>
            <span className="text-xp text-sm font-bold">
              {t("common:common.lv")}.{activeScorecard.highestLevel}
            </span>
          </div>

          <div className="bg-background/60 border-border flex flex-col gap-0.5 rounded-md border p-2.5">
            <span className="text-text-muted flex items-center gap-1">
              <CheckSquare className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.tasksCompleted")}
            </span>
            <span className="text-text text-sm font-bold">
              {activeScorecard.tasksCompleted}
            </span>
          </div>

          <div className="bg-background/60 border-border col-span-2 flex items-center justify-between rounded-md border px-2.5 py-2">
            <span className="text-text-muted flex items-center gap-1">
              <GraduationCap className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.coursesCompleted")}
            </span>
            <span className="text-text text-sm font-bold">
              {activeScorecard.coursesCompleted}
            </span>
          </div>
        </div>

        {/* Active Perks */}
        <div className="bg-background/60 border-border flex flex-col gap-1.5 rounded-md border p-3 text-xs">
          <span className="text-text-muted flex items-center gap-1 font-semibold uppercase">
            <Sparkles className="text-xp h-3.5 w-3.5" />
            {t("career:scorecard.metrics.perksTitle")} ({perks.length})
          </span>
          {groupedPerks.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {groupedPerks.map(({ perkId, stacks, label }) => (
                <span
                  key={perkId}
                  className="bg-surface border-border text-text inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                >
                  <span>{label}</span>
                  {stacks > 1 && (
                    <span className="text-xp font-mono text-[10px] font-bold">
                      ×{stacks}
                    </span>
                  )}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-text-muted">
              {t("career:scorecard.metrics.noPerks")}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          {isVictory && (
            <button
              type="button"
              onClick={handleContinueEndless}
              className="border-accent bg-accent/15 text-accent hover:bg-accent/25 flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-bold transition-all active:scale-[0.99]"
            >
              <InfinityIcon className="h-4 w-4" />
              <span>{t("career:scorecard.actions.continueEndless")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleStartNewCareer}
            className="bg-button text-button-text flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold transition-all hover:brightness-110 active:scale-[0.99]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t("career:scorecard.actions.startNewCareer")}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default CareerScorecardModal;
