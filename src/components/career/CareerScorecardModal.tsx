import { motion } from "motion/react";
import {
  AlertOctagon,
  Award,
  Briefcase,
  CalendarClock,
  CheckSquare,
  DollarSign,
  Flame,
  Gamepad2,
  GraduationCap,
  History,
  Infinity as InfinityIcon,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Trophy,
  UserCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  getCareerGoalById,
  isVictoryOutcome,
} from "../../gameEngine/careerLifecycle";
import type { CareerGrade } from "../../gameEngine/interfaces/CareerScorecard";
import { getPerkById } from "../../gameEngine/perks";
import { runModifiers } from "../../gameEngine/runSetup";
import { useGameStore } from "../../store/useGameStore";
import { Modal } from "../modals";
import { AnimatedNumber } from "../motion/AnimatedNumber";
import { useReducedMotion } from "../motion/useReducedMotion";
import { Confetti } from "../reveal/Confetti";
import { RunLogTimeline } from "./RunLogTimeline";

/** GDD 05 · Tier 4 finale: the grade slams in, then the rows count up one by one. */
const GRADE_DELAY_S = 0.1;
const ROW_DELAY_S = 0.42;
const ROW_STAGGER_S = 0.08;
const COUNT_LEAD_MS = 150;
/** Defeat desaturates slowly. It never gets confetti. */
const DEFEAT_FADE_S = 1.6;

/** Starts true once `delayMs` has passed (immediately under reduced motion). */
function useStarted(delayMs: number): boolean {
  const reduceMotion = useReducedMotion();
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setTimeout(() => setStarted(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, reduceMotion]);

  return reduceMotion || started;
}

/** A number that counts up from 0 once its row has appeared. */
function CountValue({
  value,
  delayMs,
  formatter,
  className,
}: {
  value: number;
  delayMs: number;
  formatter?: (value: number) => string;
  className?: string;
}) {
  const started = useStarted(delayMs);
  return (
    <AnimatedNumber
      value={started ? value : 0}
      formatter={formatter}
      className={className}
    />
  );
}

/** One row of the breakdown. Rows fade up in sequence after the grade slams. */
function MetricCell({
  index,
  className,
  children,
}: {
  index: number;
  className: string;
  children: React.ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.25,
        delay: ROW_DELAY_S + index * ROW_STAGGER_S,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}

/** The count for row `index` starts as its row lands. */
function rowCountDelayMs(index: number): number {
  return (ROW_DELAY_S + index * ROW_STAGGER_S) * 1000 + COUNT_LEAD_MS;
}

function getGradeBadgeClasses(grade: CareerGrade): string {
  switch (grade) {
    case "S":
      return "border-warning bg-warning/15 text-warning";
    case "A":
      return "border-success bg-success/15 text-success";
    case "B":
      return "border-accent bg-accent/15 text-accent";
    case "C":
      return "border-xp bg-xp/15 text-xp";
    case "D":
      return "border-error bg-error/15 text-error";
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
  const reduceMotion = useReducedMotion();

  if (!activeScorecard) {
    return null;
  }

  const isVictory = isVictoryOutcome(activeScorecard.outcome);
  // Goal achieved and the 520-Week horizon are finales. Burnout and bankruptcy are not.
  const isFinale = isVictory;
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
    continueEndlessMode();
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
      <motion.div
        className="relative flex flex-col gap-4"
        initial={{ filter: "grayscale(0)", opacity: 1 }}
        animate={
          isFinale
            ? { filter: "grayscale(0)", opacity: 1 }
            : { filter: "grayscale(1)", opacity: 0.9 }
        }
        transition={{ duration: reduceMotion ? 0 : DEFEAT_FADE_S, ease: "easeOut" }}
      >
        {isFinale && <Confetti />}

        {/* Grade & Outcome Banner */}
        <div
          className={`flex items-center gap-3.5 rounded-lg border p-3.5 ${
            isVictory
              ? "border-success/50 bg-success/10"
              : "border-error/50 bg-error/10"
          }`}
        >
          <motion.div
            className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg border-2 ${getGradeBadgeClasses(activeScorecard.grade)}`}
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 2.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              opacity: { duration: 0.2, delay: GRADE_DELAY_S },
              scale: reduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 300, damping: 16, delay: GRADE_DELAY_S },
            }}
          >
            <span className="text-3xl leading-none font-black">
              {activeScorecard.grade}
            </span>
          </motion.div>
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
            <p className="text-text text-xs leading-relaxed text-pretty">
              {getSubtitle()}
            </p>
          </div>
        </div>

        {/* Career Goal Tag */}
        {goalDef && (
          <div className="ui-surface flex items-center justify-between px-3 py-2 text-xs">
            <span className="text-text-muted font-medium">
              {t("career:scorecard.metrics.careerGoal")}
            </span>
            <span className="text-accent font-bold">{t(goalDef.titleKey)}</span>
          </div>
        )}

        {/* Background, Modifiers & Minigame Stats (optional schema v2 fields) */}
        {(activeScorecard.backgroundId ||
          (activeScorecard.activeModifiers &&
            activeScorecard.activeModifiers.length > 0) ||
          (activeScorecard.minigameStats &&
            activeScorecard.minigameStats.rounds > 0)) && (
          <div className="ui-surface flex flex-col gap-2 p-2.5 text-xs">
            {activeScorecard.backgroundId && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted inline-flex items-center gap-1 font-medium">
                  <UserCheck className="h-3.5 w-3.5" />
                  {t("career:scorecard.metrics.background")}
                </span>
                <span className="text-text font-semibold">
                  {t(`career:backgrounds.${activeScorecard.backgroundId}`, {
                    defaultValue: formatPerkIdFallback(
                      activeScorecard.backgroundId,
                    ),
                  })}
                </span>
              </div>
            )}
            {activeScorecard.activeModifiers &&
              activeScorecard.activeModifiers.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-text-muted inline-flex items-center gap-1 font-medium">
                    <Flame className="text-warning h-3.5 w-3.5" />
                    {t("career:scorecard.metrics.modifiers")}
                    {" · "}
                    {t("career:scorecard.metrics.modifierScore", {
                      score: runModifiers(activeScorecard.activeModifiers)
                        .scoreBonus,
                    })}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {activeScorecard.activeModifiers.map((modId) => (
                      <span
                        key={modId}
                        className="border-warning/40 bg-warning/10 text-warning rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                      >
                        {t(`career:modifiers.${modId}`, {
                          defaultValue: formatPerkIdFallback(modId),
                        })}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            {activeScorecard.minigameStats &&
              activeScorecard.minigameStats.rounds > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-muted inline-flex items-center gap-1 font-medium">
                    <Gamepad2 className="text-accent h-3.5 w-3.5" />
                    {t("career:scorecard.metrics.minigames")}
                  </span>
                  <span className="text-text font-semibold">
                    {t("career:scorecard.metrics.minigamesSummary", {
                      rounds: activeScorecard.minigameStats.rounds,
                      bestStreak: activeScorecard.minigameStats.bestStreak,
                    })}
                  </span>
                </div>
              )}
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <MetricCell
            index={0}
            className="ui-surface flex flex-col gap-0.5 p-2.5"
          >
            <span className="text-text-muted flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.weeksPlayed")}
            </span>
            <CountValue
              className="text-text text-sm font-bold"
              value={activeScorecard.weeksPlayed}
              delayMs={rowCountDelayMs(0)}
            />
          </MetricCell>

          <MetricCell
            index={1}
            className="ui-surface flex flex-col gap-0.5 p-2.5"
          >
            <span className="text-text-muted flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.peakSeniority")}
            </span>
            <span className="text-text text-sm font-bold">
              {t(`career:seniorities.${activeScorecard.peakSeniority}`, {
                defaultValue: activeScorecard.peakSeniority,
              })}
            </span>
          </MetricCell>

          <MetricCell
            index={2}
            className="ui-surface flex flex-col gap-0.5 p-2.5"
          >
            <span className="text-text-muted flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.peakSalary")}
            </span>
            <span className="text-money text-sm font-bold">
              <CountValue
                value={activeScorecard.peakSalary ?? 0}
                delayMs={rowCountDelayMs(2)}
                formatter={(value) => `$${Math.round(value).toLocaleString()}`}
              />
              /{t("common:common.weekShort")}
            </span>
          </MetricCell>

          <MetricCell
            index={3}
            className="ui-surface flex flex-col gap-0.5 p-2.5"
          >
            <span className="text-text-muted flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.netWorth")}
            </span>
            <span
              className={`text-sm font-bold ${
                activeScorecard.netWorth >= 0 ? "text-money" : "text-error"
              }`}
            >
              <CountValue
                value={activeScorecard.netWorth}
                delayMs={rowCountDelayMs(3)}
                formatter={(value) => formatCurrency(Math.round(value))}
              />
            </span>
          </MetricCell>

          <MetricCell
            index={4}
            className="ui-surface flex flex-col gap-0.5 p-2.5"
          >
            <span className="text-text-muted flex items-center gap-1">
              <Award className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.highestLevel")}
            </span>
            <span className="text-xp text-sm font-bold">
              {t("common:common.lv")}.
              <CountValue
                value={activeScorecard.highestLevel}
                delayMs={rowCountDelayMs(4)}
              />
            </span>
          </MetricCell>

          <MetricCell
            index={5}
            className="ui-surface flex flex-col gap-0.5 p-2.5"
          >
            <span className="text-text-muted flex items-center gap-1">
              <CheckSquare className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.tasksCompleted")}
            </span>
            <CountValue
              className="text-text text-sm font-bold"
              value={activeScorecard.tasksCompleted}
              delayMs={rowCountDelayMs(5)}
            />
          </MetricCell>

          <MetricCell
            index={6}
            className="ui-surface col-span-2 flex items-center justify-between px-2.5 py-2"
          >
            <span className="text-text-muted flex items-center gap-1">
              <GraduationCap className="h-3.5 w-3.5" />
              {t("career:scorecard.metrics.coursesCompleted")}
            </span>
            <CountValue
              className="text-text text-sm font-bold"
              value={activeScorecard.coursesCompleted}
              delayMs={rowCountDelayMs(6)}
            />
          </MetricCell>
        </div>

        {/* Active Perks */}
        <MetricCell
          index={7}
          className="ui-surface flex flex-col gap-1.5 p-3 text-xs"
        >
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
        </MetricCell>

        {/* Run Log Timeline */}
        {activeScorecard.runLog && activeScorecard.runLog.length > 0 && (
          <MetricCell
            index={8}
            className="ui-surface flex flex-col gap-2 p-3 text-xs"
          >
            <span className="text-text-muted flex items-center gap-1 font-semibold uppercase">
              <History className="text-accent h-3.5 w-3.5" />
              {t("career:runLog.title")} ({activeScorecard.runLog.length})
            </span>
            <RunLogTimeline entries={activeScorecard.runLog} />
          </MetricCell>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          {isVictory && (
            <button
              type="button"
              onClick={handleContinueEndless}
              className="ui-button-secondary border-accent text-accent flex flex-1 cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold"
            >
              <InfinityIcon className="h-4 w-4" />
              <span>{t("career:scorecard.actions.continueEndless")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleStartNewCareer}
            className="ui-button-primary flex flex-1 cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t("career:scorecard.actions.startNewCareer")}</span>
          </button>
        </div>
      </motion.div>
    </Modal>
  );
};

export default CareerScorecardModal;
