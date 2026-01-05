import type { Task } from "../gameEngine/interfaces/Task";
import ProgressBar from "./ProgressBar";

interface TaskProgressProps {
  task: Task;
}

const TaskProgressBar = ({
  task: {
    name,
    currentProgress,
    requiredProgress,
    rewardExp,
    duration,
    costPerProgress,
  },
}: TaskProgressProps) => {
  // 1. Calculate percentage and clamp between 0-100
  const percentage = Math.min(
    100,
    Math.max(0, (currentProgress / requiredProgress) * 100),
  );

  // 2. Format for display (e.g. 1 decimal place if needed, or integers)
  const isComplete = currentProgress >= requiredProgress;
  //   const isComplete = true;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col">
      {/* Label Row */}
      <div className="mb-2 flex items-end justify-between gap-4 px-1">
        <div>
          <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Current Task
          </span>
          <h3 className="mt-1 text-lg leading-none font-semibold text-white">
            {name}
          </h3>
        </div>
        <div className="flex flex-col gap-1 text-right">
          <span
            className={`font-mono text-xl font-bold ${isComplete ? "text-emerald-400" : "text-slate-200"}`}
          >
            {Math.floor(currentProgress)}
            <span className="mx-1 text-sm text-slate-500">/</span>
            {requiredProgress}
          </span>
          <div className="font-mono text-xs text-slate-500">
            {percentage.toFixed(0)}% Complete
          </div>
        </div>
      </div>

      <ProgressBar
        color={"bg-indigo-600"}
        height="h-4"
        percentage={60}
        isComplete={isComplete}
      />

      <div className="flex justify-between py-4">
        <div className="flex flex-col">
          <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Rewards
          </span>
          <span className="font-mono text-lg text-blue-400">
            +{rewardExp} Exp
          </span>
        </div>
        <div className="flex flex-col items-center justify-center gap-1">
          <div className="flex gap-1">
            <button
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-3 font-bold text-white shadow-lg transition-all active:scale-95 ${isComplete ? "bg-emerald-600 shadow-emerald-900/50 hover:bg-emerald-500" : "bg-indigo-600 shadow-indigo-900/50 hover:bg-indigo-500"}`}
              type="button"
            >
              {isComplete ? "Claim Rewards" : "Work on the Task"}
            </button>
            <div className="flex items-center">
              <img className="h-6 w-6" src="../public/energy.svg" />
              <span className="font-medium tracking-wide text-yellow-300">
                {costPerProgress}
              </span>
            </div>
          </div>
          <span className="text-sm font-medium text-slate-500">
            {duration} weeks left
          </span>
        </div>
      </div>
    </div>
  );
};

export default TaskProgressBar;
