import { t } from "i18next";
import { useGameStore } from "../store/useGameStore";
import ProgressBar from "./ProgressBar";

const CourseFinalProject = () => {
  const { currentCourseFinalProject } = useGameStore();
  const percentage = currentCourseFinalProject
    ? Math.min(
        100,
        Math.max(
          0,
          (currentCourseFinalProject.currentProgress /
            currentCourseFinalProject.requiredProgress) *
            100,
        ),
      )
    : 0;
  const isComplete = currentCourseFinalProject
    ? currentCourseFinalProject.currentProgress >=
      currentCourseFinalProject.requiredProgress
    : false;
  return (
    <div className="flex flex-col">
      <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
        Final Project
      </span>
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
          color={`bg-primary`}
          height="h-4"
          percentage={percentage}
          isComplete={isComplete}
        />
      </div>
    </div>
  );
};

export default CourseFinalProject;
