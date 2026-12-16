import { useState } from "react";
import {
  Award,
  ChevronDown,
  ChevronUp,
  Flame,
  Gamepad2,
  History,
  Sparkles,
  Trophy,
  UserCheck,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  CAREER_GOALS,
  getCareerGoalById,
  getPersonalBestsByGoal,
  isVictoryOutcome,
  summarizeCareerHistory,
} from "../../gameEngine/careerLifecycle";
import type { CareerGrade } from "../../gameEngine/interfaces/CareerScorecard";
import { getPerkById } from "../../gameEngine/perks";
import { runModifiers } from "../../gameEngine/runSetup";
import { useGameStore } from "../../store/useGameStore";
import { RunLogTimeline } from "./RunLogTimeline";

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

function formatIdFallback(id: string): string {
  return id
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const CareerHistorySection = () => {
  const { t } = useTranslation(["common", "career", "perks"]);
  const careerHistory = useGameStore((state) => state.careerHistory);
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);

  const summary = summarizeCareerHistory(careerHistory);
  const personalBests = getPersonalBestsByGoal(careerHistory);
  const hasAnyGoalBest = Object.keys(personalBests).length > 0;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <History className="text-accent h-5 w-5" />
        <h2 className="text-lg font-semibold">{t("career:history.title")}</h2>
      </div>

      {careerHistory.length === 0 ? (
        <div className="ui-card flex flex-col gap-1 p-4 text-sm">
          <span className="text-text font-semibold">
            {t("career:history.emptyTitle")}
          </span>
          <p className="text-text-muted text-xs leading-relaxed">
            {t("career:history.emptyDescription")}
          </p>
        </div>
      ) : (
        <>
          {/* Summary Highlights */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="ui-card flex flex-col items-center gap-0.5 p-2.5">
              <span className="text-text-muted">
                {t("career:history.bestGrade")}
              </span>
              <span
                className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-md border text-sm font-black ${
                  summary.bestGrade
                    ? getGradeBadgeClasses(summary.bestGrade)
                    : ""
                }`}
              >
                {summary.bestGrade}
              </span>
            </div>
            <div className="ui-card flex flex-col items-center justify-center gap-0.5 p-2.5">
              <span className="text-text-muted">
                {t("career:history.totalRuns")}
              </span>
              <span className="text-text text-lg font-bold">
                {summary.totalRuns}
              </span>
            </div>
            <div className="ui-card flex flex-col items-center justify-center gap-0.5 p-2.5">
              <span className="text-text-muted">
                {t("career:history.victories")}
              </span>
              <span className="text-success text-lg font-bold">
                {summary.victories}
              </span>
            </div>
          </div>

          {/* Personal Bests per Career Goal */}
          {hasAnyGoalBest && (
            <div className="ui-card flex flex-col gap-2 p-3 text-xs">
              <span className="text-text-muted flex items-center gap-1.5 font-semibold uppercase">
                <Award className="text-accent h-3.5 w-3.5" />
                {t("career:history.personalBestsTitle")}
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {CAREER_GOALS.map((goal) => {
                  const best = personalBests[goal.id];
                  if (!best) return null;
                  return (
                    <div
                      key={goal.id}
                      className="ui-surface flex flex-col gap-1 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-text truncate font-semibold">
                          {t(goal.titleKey)}
                        </span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-black ${getGradeBadgeClasses(best.bestGrade)}`}
                        >
                          {best.bestGrade}
                        </span>
                      </div>
                      <span className="text-text-muted text-[11px]">
                        {best.fastestWinWeeks !== null
                          ? t("career:history.fastestWinLabel", {
                              weeks: best.fastestWinWeeks,
                            })
                          : t("career:history.noWinYet")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Best Run Highlight */}
          {summary.bestRun && (
            <div className="border-warning/40 bg-warning/10 flex items-center justify-between gap-3 rounded-lg border p-3 text-xs">
              <div className="flex items-start gap-2.5">
                <Trophy className="text-warning mt-0.5 h-4 w-4 shrink-0" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-warning font-bold uppercase">
                    {t("career:history.bestRunTitle")}
                  </span>
                  <span className="text-text font-semibold">
                    {summary.bestRun.playerName} ·{" "}
                    {t(`career:seniorities.${summary.bestRun.peakSeniority}`, {
                      defaultValue: summary.bestRun.peakSeniority,
                    })}{" "}
                    ·{" "}
                    {t("career:history.weeksLabel", {
                      weeks: summary.bestRun.weeksPlayed,
                    })}
                  </span>
                </div>
              </div>
              <span className="text-money shrink-0 font-bold">
                {formatCurrency(summary.bestRun.netWorth)}
              </span>
            </div>
          )}

          {/* Past Runs List */}
          <ul className="flex flex-col gap-2">
            {careerHistory.map((entry) => {
              const isWin = isVictoryOutcome(entry.outcome);
              const goalDef = entry.careerGoalId
                ? getCareerGoalById(entry.careerGoalId)
                : null;
              const isExpanded = expandedRunId === entry.id;
              const perks = entry.acquiredPerks ?? [];
              const runLog = entry.runLog ?? [];
              const modifiers = entry.activeModifiers ?? [];
              const minigameRounds = entry.minigameStats?.rounds ?? 0;

              return (
                <li
                  key={entry.id}
                  className="ui-card flex flex-col gap-2.5 p-3 text-xs"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedRunId(isExpanded ? null : entry.id)
                    }
                    className="flex w-full cursor-pointer items-start gap-3 text-left"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 text-lg font-black ${getGradeBadgeClasses(entry.grade)}`}
                    >
                      {entry.grade}
                    </div>
                    <div className="flex flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-text text-sm font-bold">
                          {entry.playerName}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              isWin
                                ? "bg-success/15 text-success"
                                : "bg-error/15 text-error"
                            }`}
                          >
                            {t(`career:history.outcomes.${entry.outcome}`)}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="text-text-muted h-4 w-4" />
                          ) : (
                            <ChevronDown className="text-text-muted h-4 w-4" />
                          )}
                        </div>
                      </div>

                      <div className="text-text-muted flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        {goalDef && (
                          <span className="text-accent inline-flex items-center gap-1 font-medium">
                            <Award className="h-3 w-3" />
                            {t(goalDef.titleKey)}
                          </span>
                        )}
                        <span>
                          {t(`career:seniorities.${entry.peakSeniority}`, {
                            defaultValue: entry.peakSeniority,
                          })}
                        </span>
                        <span>
                          {t("career:history.weeksLabel", {
                            weeks: entry.weeksPlayed,
                          })}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="text-text-muted">
                          {t("career:history.tasksLabel", {
                            count: entry.tasksCompleted,
                          })}{" "}
                          ·{" "}
                          {t("career:history.coursesLabel", {
                            count: entry.coursesCompleted,
                          })}
                        </span>
                        <span
                          className={`font-bold ${
                            entry.netWorth >= 0 ? "text-money" : "text-error"
                          }`}
                        >
                          {formatCurrency(entry.netWorth)}
                        </span>
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-border flex flex-col gap-2.5 border-t pt-2.5">
                      {/* Optional schema v2 metadata */}
                      {(entry.backgroundId ||
                        modifiers.length > 0 ||
                        minigameRounds > 0) && (
                        <div className="ui-surface flex flex-col gap-1.5 p-2.5">
                          {entry.backgroundId && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-text-muted inline-flex items-center gap-1">
                                <UserCheck className="h-3.5 w-3.5" />
                                {t("career:scorecard.metrics.background")}
                              </span>
                              <span className="text-text font-semibold">
                                {t(`career:backgrounds.${entry.backgroundId}`, {
                                  defaultValue: formatIdFallback(
                                    entry.backgroundId,
                                  ),
                                })}
                              </span>
                            </div>
                          )}
                          {modifiers.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="text-text-muted inline-flex items-center gap-1">
                                <Flame className="text-warning h-3.5 w-3.5" />
                                {t("career:scorecard.metrics.modifiers")}
                                {" · "}
                                {t("career:scorecard.metrics.modifierScore", {
                                  score: runModifiers(modifiers).scoreBonus,
                                })}
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {modifiers.map((modId) => (
                                  <span
                                    key={modId}
                                    className="border-warning/40 bg-warning/10 text-warning rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                                  >
                                    {t(`career:modifiers.${modId}`, {
                                      defaultValue: formatIdFallback(modId),
                                    })}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          {minigameRounds > 0 && entry.minigameStats && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-text-muted inline-flex items-center gap-1">
                                <Gamepad2 className="text-accent h-3.5 w-3.5" />
                                {t("career:scorecard.metrics.minigames")}
                              </span>
                              <span className="text-text font-semibold">
                                {t("career:scorecard.metrics.minigamesSummary", {
                                  rounds: entry.minigameStats.rounds,
                                  bestStreak: entry.minigameStats.bestStreak,
                                })}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Acquired Perks */}
                      {perks.length > 0 && (
                        <div className="flex flex-col gap-1">
                          <span className="text-text-muted inline-flex items-center gap-1 font-semibold uppercase">
                            <Sparkles className="text-xp h-3 w-3" />
                            {t("career:scorecard.metrics.perksTitle")} (
                            {perks.length})
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {Array.from(
                              perks.reduce((counts, id) => {
                                counts.set(id, (counts.get(id) ?? 0) + 1);
                                return counts;
                              }, new Map<string, number>()),
                              ([perkId, stacks]) => {
                                const perk = getPerkById(perkId);
                                return (
                                  <span
                                    key={perkId}
                                    className="bg-surface border-border text-text inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                                  >
                                    <span>
                                      {perk
                                        ? t(perk.nameKey)
                                        : formatIdFallback(perkId)}
                                    </span>
                                    {stacks > 1 && (
                                      <span className="text-xp font-mono text-[10px]">
                                        ×{stacks}
                                      </span>
                                    )}
                                  </span>
                                );
                              },
                            )}
                          </div>
                        </div>
                      )}

                      {/* Run Log Timeline */}
                      <div className="flex flex-col gap-1.5">
                        <span className="text-text-muted inline-flex items-center gap-1 font-semibold uppercase">
                          <History className="text-accent h-3 w-3" />
                          {t("career:runLog.title")}
                          {runLog.length > 0 ? ` (${runLog.length})` : ""}
                        </span>
                        <RunLogTimeline entries={runLog} />
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
};

export default CareerHistorySection;
