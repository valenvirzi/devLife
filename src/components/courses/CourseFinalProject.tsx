import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import ProgressBar from "../ProgressBar";
import { Zap } from "lucide-react";
import { toast } from "../../store/useToastStore";

const CourseFinalProject = () => {
  const { t } = useTranslation();
  const {
    currentCourse,
    currentCourseFinalProject,
    addProgressToCurrentCourseFinalProject,
    claimCompletedCourseRewards,
  } = useGameStore();
  const currentProgress = currentCourseFinalProject?.currentProgress ?? 0;
  const requiredProgress = currentCourseFinalProject?.requiredProgress ?? 1;
  const percentage = Math.min(
    100,
    Math.max(0, (currentProgress / requiredProgress) * 100),
  );
  const isComplete = currentCourseFinalProject
    ? currentCourseFinalProject.currentProgress >=
      currentCourseFinalProject.requiredProgress
    : false;

  const handleWorkOnFinalProject = () => {
    // TODO: Make currentEnergy always visible in the UI, specially when working on tasks and final projects, so the player can make informed decisions about when to work on them and when to rest, and also so they can see the impact of their energy stat on their work sessions. This will also allow us to implement mechanics that interact with energy in a more transparent way, like energy boosts or penalties based on certain actions or outcomes.

    // TODO: Make bonusProgress come from minigame outcome
    const result = addProgressToCurrentCourseFinalProject(0);
    if (result.error) {
      toast.error(
        result.error ? t(`errors:${result.error}`) : t("errors:unknown"),
      );
    }
  };

  const handleClaimRewards = () => {
    const result = claimCompletedCourseRewards();
    if (result.success) {
      toast.success(t("courses:courses.rewardsClaimed"));
    } else {
      toast.error(
        result.error ? t(`errors:${result.error}`) : t("errors:unknown"),
      );
    }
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
          <h3 className="font-semibold">{currentCourseFinalProject?.title}</h3>
          <p className="text-text-muted text-xs">
            {currentCourseFinalProject?.description}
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
      <div className="flex items-center gap-1">
        <button
          className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded p-2 text-sm font-bold transition-all active:scale-95 ${isComplete ? "bg-success text-button-text hover:brightness-110" : "bg-button text-button-text hover:brightness-110"}`}
          type="button"
          onClick={isComplete ? handleClaimRewards : handleWorkOnFinalProject}
        >
          <span>
            {isComplete
              ? t("common.claimRewards")
              : t("courses:courses.workOnProject")}
          </span>
          {isComplete ? null : (
            <div className="flex items-center gap-0.5">
              <Zap strokeWidth={3} className="text-energy-stat h-4 w-4" />
              <span className="text-energy-stat font-medium tracking-wide">
                {currentCourse?.statImpact.energy ?? 0}
              </span>
            </div>
          )}
        </button>
      </div>
    </div>
  );
};

export default CourseFinalProject;
