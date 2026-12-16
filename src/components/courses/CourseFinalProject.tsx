import { useTranslation } from "react-i18next";
import { useState } from "react";
import { getEffectiveWorkEnergyCost } from "../../gameEngine/perks";
import { useGameStore } from "../../store/useGameStore";
import ProgressBar from "../ProgressBar";
import { Zap } from "lucide-react";
import { getFinalProjectSessionsLeft } from "../../gameEngine/workSessions";

const CourseFinalProject = () => {
  const { t } = useTranslation(["common", "courses", "perks", "errors"]);
  const {
    player,
    currentCourse,
    currentCourseFinalProject,
    addProgressToCurrentCourseFinalProject,
    claimCompletedCourseRewards,
    crunchCurrentCourseFinalProject,
  } = useGameStore();
  const [workSummary, setWorkSummary] = useState("");
  const currentProgress = currentCourseFinalProject?.currentProgress ?? 0;
  const requiredProgress = currentCourseFinalProject?.requiredProgress ?? 1;
  const effectiveEnergyCost = getEffectiveWorkEnergyCost(
    player,
    currentCourse?.statImpact.energy ?? 0,
  );
  const percentage = Math.min(
    100,
    Math.max(0, (currentProgress / requiredProgress) * 100),
  );
  const isComplete = currentCourseFinalProject
    ? currentCourseFinalProject.currentProgress >=
      currentCourseFinalProject.requiredProgress
    : false;
  const sessionsLeft =
    currentCourse && currentCourseFinalProject
      ? getFinalProjectSessionsLeft(
          player,
          currentCourse,
          currentCourseFinalProject,
        )
      : 0;
  const canWork =
    !isComplete &&
    player.currentEnergy >= effectiveEnergyCost &&
    Boolean(currentCourseFinalProject);

  const handleWorkOnFinalProject = () => {
    if (!canWork) return;
    addProgressToCurrentCourseFinalProject(0);
  };

  const handleCrunchFinalProject = () => {
    if (!canWork) return;
    const result = crunchCurrentCourseFinalProject();
    if (result.success) {
      setWorkSummary(
        t("courses:courses.sessionSummary", {
          sessions: result.sessionsCompleted,
          progress: result.progressAdded,
          energy: result.energySpent,
        }),
      );
    }
  };

  const handleClaimRewards = () => {
    claimCompletedCourseRewards();
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
            {t("courses:courses.finalProject")}
          </span>
          <span
            className={`text-sm font-medium ${
              !isComplete && (currentCourse?.duration ?? 0) <= 1
                ? "text-warning font-bold"
                : "text-text-muted"
            }`}
          >
            {t("courses:courses.weeksLeft", {
              count: currentCourse?.duration ?? 0,
            })}
          </span>
        </div>

        <div>
          <h3 className="font-semibold">
            {currentCourseFinalProject?.titleKey
              ? t(currentCourseFinalProject.titleKey, {
                  defaultValue: currentCourseFinalProject.title,
                })
              : currentCourseFinalProject?.title}
          </h3>
          <p className="text-text-muted text-xs">
            {currentCourseFinalProject?.descriptionKey
              ? t(currentCourseFinalProject.descriptionKey, {
                  defaultValue: currentCourseFinalProject.description,
                })
              : currentCourseFinalProject?.description}
          </p>
        </div>
        <div>
          <div className="flex flex-col text-right">
            <span
              className={`font-mono text-xl font-bold ${isComplete ? "text-success" : "text-text"}`}
            >
              {Math.floor(currentCourseFinalProject?.currentProgress ?? 0)}
              <span className="text-text-muted mx-1 text-sm">/</span>
              {currentCourseFinalProject?.requiredProgress}
            </span>
            <span className="text-text-muted font-mono text-xs">
              {percentage.toFixed(0)}% {t("common.complete")}
            </span>
          </div>
          <ProgressBar
            color="bg-primary"
            height="h-4"
            current={currentProgress}
            max={requiredProgress}
            isComplete={isComplete}
          />
        </div>
      </div>
      {!isComplete && (
        <div className="text-text-muted flex items-center justify-between text-xs">
          <span>
            {t("courses:courses.sessionsLeft", { count: sessionsLeft })}
          </span>
          <span>
            {t("courses:courses.sessionCost", { cost: effectiveEnergyCost })}
          </span>
        </div>
      )}
      <div className="flex items-center gap-1">
        <button
          className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 p-2 text-sm font-bold ${isComplete ? "ui-button-success" : "ui-button-primary"}`}
          type="button"
          onClick={isComplete ? handleClaimRewards : handleWorkOnFinalProject}
          disabled={!isComplete && !canWork}
          title={!isComplete && !canWork ? t("courses:courses.notEnoughEnergy") : undefined}
        >
          <span>
            {isComplete
              ? t("common.claimRewards")
              : t("courses:courses.workOnProject")}
          </span>
          {isComplete ? null : (
            <div className="flex items-center gap-0.5">
              <Zap strokeWidth={3} className="h-4 w-4" aria-hidden="true" />
              <span className="font-medium tracking-wide">
                {effectiveEnergyCost}
              </span>
            </div>
          )}
        </button>
        {!isComplete && (
          <button
            className="ui-button-secondary flex h-10 w-full cursor-pointer items-center justify-center p-2 text-sm font-bold"
            type="button"
            onClick={handleCrunchFinalProject}
            disabled={!canWork}
            title={!canWork ? t("courses:courses.notEnoughEnergy") : undefined}
          >
            {t("courses:courses.crunch")}
          </button>
        )}
      </div>
      {workSummary && (
        <span className="text-text-muted text-xs" aria-live="polite">
          {workSummary}
        </span>
      )}
    </div>
  );
};

export default CourseFinalProject;
