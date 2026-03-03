import { useTranslation } from "react-i18next";
import type { Task } from "../../gameEngine/interfaces/Task";
import { useGameStore } from "../../store/useGameStore";
import ProgressBar from "../ProgressBar";
import { ArrowBigUpDash, Zap } from "lucide-react";

interface JobTaskProps {
  task: Task;
}

const JobTask = ({ task }: JobTaskProps) => {
  const { t } = useTranslation();
  const {
    addProgressToCurrentJobTask,
    claimJobTaskRewards,
    generateNewJobTask,
  } = useGameStore();

  // Calculate percentage and clamp between 0-100
  const percentage = Math.min(
    100,
    Math.max(0, (task.currentProgress / task.requiredProgress) * 100),
  );

  const isComplete = task.currentProgress >= task.requiredProgress;

  const handleWorkOnTask = () => {
    // TODO: Make currentEnergy always visible in the UI, specially when working on tasks and final projects, so the player can make informed decisions about when to work on them and when to rest, and also so they can see the impact of their energy stat on their work sessions. This will also allow us to implement mechanics that interact with energy in a more transparent way, like energy boosts or penalties based on certain actions or outcomes.
    // TODO: Make bonusProgress come from minigame outcome
    // TODO: Finish the toast behavior in this function
    addProgressToCurrentJobTask();
  };

  const handleClaimRewards = () => {
    // TODO: Finish the toast behavior in this function
    claimJobTaskRewards();
    generateNewJobTask();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
            {t("jobs:jobs.currentTask")}
          </span>
          <span
            className={`text-sm font-medium ${task.duration < 2 ? "text-error" : "text-text-muted"}`}
          >
            {task.duration < 2 ? "⚠ " : ""}
            {task.duration} {t("common.weeksLeft")}
          </span>
        </div>
        <h3 className="text-text leading-none font-semibold text-pretty">
          {task.name}
        </h3>
      </div>
      <div>
        <div className="flex flex-col text-right">
          <span
            className={`font-mono text-xl font-bold ${isComplete ? "text-success" : "text-text"}`}
          >
            {Math.floor(task.currentProgress)}
            <span className="text-text-muted mx-1 text-sm">/</span>
            {task.requiredProgress}
          </span>
          <span className="text-text-muted font-mono text-xs">
            {percentage.toFixed(0)}% {t("common.complete")}
          </span>
        </div>
        <ProgressBar
          color="bg-primary"
          height="h-4"
          current={task.currentProgress}
          max={task.requiredProgress}
          isComplete={isComplete}
        />
      </div>
      <div className="flex flex-col justify-between gap-4">
        <div className="flex items-center gap-1">
          <button
            className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded p-2 text-sm font-bold transition-all active:scale-95 ${isComplete ? "bg-success text-button-text hover:brightness-110" : "bg-button text-button-text hover:brightness-110"}`}
            type="button"
            onClick={isComplete ? handleClaimRewards : handleWorkOnTask}
          >
            <span>
              {isComplete
                ? t("common.claimRewards")
                : t("jobs:jobs.workOnTask")}
            </span>
            {isComplete ? null : (
              <div className="flex items-center gap-0.5">
                <Zap strokeWidth={3} className="text-energy-stat h-4 w-4" />
                <span className="text-energy-stat font-medium tracking-wide">
                  {task.costPerProgress}
                </span>
              </div>
            )}
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
            {t("common.rewards")}
          </span>
          <li className="flex items-center gap-1">
            <ArrowBigUpDash className="text-xp h-5 w-5" />
            <span className="font-semibold">+{task.rewardExp} XP</span>
          </li>
        </div>
      </div>
    </div>
  );
};

export default JobTask;
