import { t } from "i18next";
import type { Task } from "../gameEngine/interfaces/Task";
import { useGameStore } from "../store/useGameStore";
import ProgressBar from "./ProgressBar";

interface JobTaskProps {
  task: Task;
}

const JobTask = ({ task }: JobTaskProps) => {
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
    addProgressToCurrentJobTask();
  };

  const handleClaimRewards = () => {
    claimJobTaskRewards();
    generateNewJobTask();
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            {t("jobs:jobs.currentTask")}
          </span>
          <span
            className={`text-sm font-medium ${task.duration < 2 ? "text-rose-400" : "text-amber-400"}`}
          >
            {task.duration < 2 ? "⚠ " : ""}
            {task.duration} {t("jobs:jobs.weeksLeft")}
          </span>
        </div>
        <h3 className="leading-none font-semibold text-pretty text-white">
          {task.name}
        </h3>
      </div>
      <div>
        <div className="flex flex-col text-right">
          <span
            className={`font-mono text-xl font-bold ${isComplete ? "text-emerald-400" : "text-slate-200"}`}
          >
            {Math.floor(task.currentProgress)}
            <span className="mx-1 text-sm text-slate-500">/</span>
            {task.requiredProgress}
          </span>
          <span className="font-mono text-xs text-slate-500">
            {percentage.toFixed(0)}% {t("common.complete")}
          </span>
        </div>
        <ProgressBar
          color={"bg-indigo-600"}
          height="h-4"
          percentage={percentage}
          isComplete={isComplete}
        />
      </div>
      <div className="flex flex-col justify-between gap-4">
        <div className="flex items-center gap-1">
          <button
            className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded p-2 text-sm font-bold text-white shadow-lg transition-all active:scale-95 ${isComplete ? "bg-emerald-600 shadow-emerald-900/50 hover:bg-emerald-500" : "bg-indigo-600 shadow-indigo-900/50 hover:bg-indigo-500"}`}
            type="button"
            onClick={isComplete ? handleClaimRewards : handleWorkOnTask}
          >
            <span>
              {isComplete
                ? t("common.claimRewards")
                : t("jobs:jobs.workOnTask")}
            </span>
            {isComplete ? null : (
              <div className="flex items-center">
                <img className="h-6 w-6" src="/energy.svg" />
                <span className="font-medium tracking-wide text-yellow-300">
                  {task.costPerProgress}
                </span>
              </div>
            )}
          </button>
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            {t("common.rewards")}
          </span>
          <span className="text-lg font-semibold text-blue-400">
            +{task.rewardExp} XP
          </span>
        </div>
      </div>
    </div>
  );
};

export default JobTask;
