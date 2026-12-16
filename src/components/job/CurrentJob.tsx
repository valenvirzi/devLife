import {
  Award,
  Briefcase,
  Check,
  Clock,
  MessageSquare,
  TrendingUp,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  MAX_MISSED_TASK_STRIKES,
  evaluatePromotionReadiness,
} from "../../gameEngine/jobEngine";
import { useGameStore } from "../../store/useGameStore";
import RemoteTag from "../RemoteTag";
import JobTask from "./JobTask";
import ProgressRing from "./ProgressRing";

const CurrentJob = () => {
  const { t } = useTranslation();
  const state = useGameStore();
  const {
    currentJob,
    currentJobTask,
    currentJobMissedTasks,
    player,
    requestPromotion,
  } = state;

  if (!currentJob) return null;

  const tenure = player.currentJobTenure ?? 0;
  const contractRemaining =
    currentJob.duration !== undefined
      ? Math.max(0, currentJob.duration - tenure)
      : null;
  const promotionReadiness = evaluatePromotionReadiness(state);

  const handleRequestPromotion = () => {
    requestPromotion();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <h3 className="text-text-muted font-medium tracking-wider uppercase">
            {t("jobs:jobs.yourJob")}
          </h3>
          {currentJob.isRemote && <RemoteTag />}
        </div>
        <div className="flex justify-between gap-1">
          <h2 className="text-text text-lg font-bold tracking-tight">
            {currentJob.titleKey
              ? t(currentJob.titleKey, {
                  ...currentJob.titleParams,
                  defaultValue: currentJob.title,
                })
              : currentJob.title}
          </h2>
          <span className="mt-1 min-w-[9ch] text-text-muted text-right text-sm font-semibold uppercase">
            {t(`jobs:templates.levels.${currentJob.seniorityLevel}`, {
              defaultValue: currentJob.seniorityLevel,
            })}
          </span>
        </div>
        <div className="text-text-muted flex items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-2">
            <Briefcase className="h-3.5 w-3.5" />
            <span>{currentJob.company}</span>
          </div>
          <span className="text-money font-bold">
            ${currentJob.salary}
            <span className="text-text-muted text-xs">/{t("common.week")}</span>
          </span>
        </div>

        {/* Tenure, Contract Countdown, Strikes Pips & Active Modifiers */}
        <div className="ui-surface mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 text-xs">
          <span className="text-text-muted flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {t("jobs:currentJob.tenure", { weeks: tenure })}
          </span>

          {contractRemaining !== null && currentJob.duration && (
            <span className="border-warning/40 bg-warning/10 text-warning inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-semibold">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {t("jobs:currentJob.contractRemaining", {
                weeks: contractRemaining,
              })}
            </span>
          )}

          {/* 3-pip strikes indicator */}
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              currentJobMissedTasks > 0 ? "text-error" : "text-text-muted"
            }`}
            aria-label={t("jobs:currentJob.missedStrikes", {
              strikes: currentJobMissedTasks,
              max: MAX_MISSED_TASK_STRIKES,
            })}
          >
            <span>{t("jobs:currentJob.strikesLabel")}</span>
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: MAX_MISSED_TASK_STRIKES }).map((_, idx) => {
                const isStruck = idx < currentJobMissedTasks;
                return (
                  <span
                    key={idx}
                    className={`inline-block h-2.5 w-2.5 rounded-full border ${
                      isStruck
                        ? "border-error bg-error"
                        : "border-border bg-surface-muted"
                    }`}
                  />
                );
              })}
            </span>
          </span>

          {currentJob.statImpact.learningSkills ? (
            <span className="text-xp flex items-center gap-1 font-semibold">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              +{Number(currentJob.statImpact.learningSkills.toFixed(2))}% {t("stats.xpBonus")}
            </span>
          ) : null}

          {currentJob.statImpact.softSkills ? (
            <span className="text-accent flex items-center gap-1 font-semibold">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              +{currentJob.statImpact.softSkills} {t("stats.softSkills")}
            </span>
          ) : null}
        </div>
      </div>

      {currentJobTask && <JobTask task={currentJobTask} />}

      {/* Promotion Readiness & Request Promotion */}
      {promotionReadiness && (
        <div className="ui-surface flex flex-col gap-2.5 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Award className="text-xp h-4 w-4 shrink-0" />
              <h4 className="text-text text-sm font-bold">
                {t("jobs:promotion.title")}
              </h4>
            </div>
            <span className="text-text-muted text-xs font-semibold">
              →{" "}
              {t(
                `jobs:templates.levels.${promotionReadiness.nextJob.seniorityLevel}`,
                { defaultValue: promotionReadiness.nextJob.seniorityLevel },
              )}
              {promotionReadiness.salaryRaise > 0 && (
                <span className="text-money ml-1">
                  (+${promotionReadiness.salaryRaise}/{t("common.weekShort")})
                </span>
              )}
            </span>
          </div>

          <ul className="flex flex-col gap-2 text-xs">
            <li className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <ProgressRing
                  percent={
                    promotionReadiness.requiredTenure > 0
                      ? (promotionReadiness.currentTenure /
                          promotionReadiness.requiredTenure) *
                        100
                      : 100
                  }
                  size={24}
                  strokeWidth={3}
                  colorClass={
                    promotionReadiness.tenureMet
                      ? "text-success"
                      : "text-primary"
                  }
                >
                  {promotionReadiness.tenureMet && (
                    <Check className="text-success h-3 w-3" aria-hidden="true" />
                  )}
                </ProgressRing>
                <span>{t("jobs:promotion.tenureRequirement")}</span>
              </span>
              <span
                className={`font-mono font-semibold ${
                  promotionReadiness.tenureMet
                    ? "text-success"
                    : "text-text-muted"
                }`}
              >
                {promotionReadiness.currentTenure}/
                {promotionReadiness.requiredTenure} {t("common.weekShort")}
              </span>
            </li>

            <li className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <ProgressRing
                  percent={
                    promotionReadiness.requiredCompletedTasks > 0
                      ? (promotionReadiness.completedTasks /
                          promotionReadiness.requiredCompletedTasks) *
                        100
                      : 100
                  }
                  size={24}
                  strokeWidth={3}
                  colorClass={
                    promotionReadiness.tasksMet
                      ? "text-success"
                      : "text-primary"
                  }
                >
                  {promotionReadiness.tasksMet && (
                    <Check className="text-success h-3 w-3" aria-hidden="true" />
                  )}
                </ProgressRing>
                <span>{t("jobs:promotion.tasksRequirement")}</span>
              </span>
              <span
                className={`font-mono font-semibold ${
                  promotionReadiness.tasksMet
                    ? "text-success"
                    : "text-text-muted"
                }`}
              >
                {promotionReadiness.completedTasks}/
                {promotionReadiness.requiredCompletedTasks}
              </span>
            </li>

            <li className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <ProgressRing
                  percent={
                    promotionReadiness.requiredSkillMatchPercent > 0
                      ? (promotionReadiness.skillMatchPercent /
                          promotionReadiness.requiredSkillMatchPercent) *
                        100
                      : 100
                  }
                  size={24}
                  strokeWidth={3}
                  colorClass={
                    promotionReadiness.skillsMet
                      ? "text-success"
                      : "text-primary"
                  }
                >
                  {promotionReadiness.skillsMet && (
                    <Check className="text-success h-3 w-3" aria-hidden="true" />
                  )}
                </ProgressRing>
                <span>{t("jobs:promotion.skillsRequirement")}</span>
              </span>
              <span
                className={`font-mono font-semibold ${
                  promotionReadiness.skillsMet
                    ? "text-success"
                    : "text-text-muted"
                }`}
              >
                {promotionReadiness.skillMatchPercent}% /{" "}
                {promotionReadiness.requiredSkillMatchPercent}%
              </span>
            </li>
          </ul>

          {!promotionReadiness.skillsMet && (
            <div className="flex flex-wrap gap-1.5">
              {!promotionReadiness.programmingSkillsMet && (
                <span className="border-border bg-background text-text-muted rounded border px-1.5 py-0.5 text-[11px]">
                  {t("stats.programmingSkills")} {t("common.lv")}.
                  {promotionReadiness.requiredProgrammingSkills}
                </span>
              )}
              {promotionReadiness.nextTierRequirements
                .filter((req) => !req.isMet)
                .slice(0, 4)
                .map((req) => (
                  <span
                    key={req.name}
                    className="border-border bg-background text-text-muted rounded border px-1.5 py-0.5 text-[11px]"
                  >
                    {t(`skills.${req.name}`, { defaultValue: req.name })}{" "}
                    {t("common.lv")}.{req.level}
                  </span>
                ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-text-muted text-xs">
              {t("jobs:promotion.approvalChance", {
                chance: promotionReadiness.approvalChancePercent,
              })}
            </span>
            <button
              type="button"
              disabled={!promotionReadiness.isEligible}
              onClick={handleRequestPromotion}
              className={`ui-button-primary px-3 py-1.5 text-xs font-bold ${
                promotionReadiness.isEligible ? "cursor-pointer" : ""
              }`}
            >
              {promotionReadiness.cooldownWeeks > 0
                ? t("jobs:promotion.cooldownButton", {
                    weeks: promotionReadiness.cooldownWeeks,
                  })
                : t("jobs:promotion.requestButton")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CurrentJob;
