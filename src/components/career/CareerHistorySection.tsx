import { Award, History, Trophy } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getCareerGoalById,
  isVictoryOutcome,
  summarizeCareerHistory,
} from "../../gameEngine/careerLifecycle";
import type { CareerGrade } from "../../gameEngine/interfaces/CareerScorecard";
import { useGameStore } from "../../store/useGameStore";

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

const CareerHistorySection = () => {
  const { t } = useTranslation(["common", "career"]);
  const careerHistory = useGameStore((state) => state.careerHistory);
  const summary = summarizeCareerHistory(careerHistory);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <History className="text-accent h-5 w-5" />
        <h2 className="text-lg font-semibold">{t("career:history.title")}</h2>
      </div>

      {careerHistory.length === 0 ? (
        <div className="bg-surface border-border flex flex-col gap-1 rounded-lg border p-4 text-sm">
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
            <div className="bg-surface border-border flex flex-col items-center gap-0.5 rounded-lg border p-2.5">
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
            <div className="bg-surface border-border flex flex-col items-center justify-center gap-0.5 rounded-lg border p-2.5">
              <span className="text-text-muted">
                {t("career:history.totalRuns")}
              </span>
              <span className="text-text text-lg font-bold">
                {summary.totalRuns}
              </span>
            </div>
            <div className="bg-surface border-border flex flex-col items-center justify-center gap-0.5 rounded-lg border p-2.5">
              <span className="text-text-muted">
                {t("career:history.victories")}
              </span>
              <span className="text-success text-lg font-bold">
                {summary.victories}
              </span>
            </div>
          </div>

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
              return (
                <li
                  key={entry.id}
                  className="bg-surface border-border flex items-start gap-3 rounded-lg border p-3 text-xs"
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
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isWin
                            ? "bg-success/15 text-success"
                            : "bg-error/15 text-error"
                        }`}
                      >
                        {t(`career:history.outcomes.${entry.outcome}`)}
                      </span>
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
