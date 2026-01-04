import ProgressBar from "./ProgressBar";

interface TaskProgressProps {
  taskName: string;
  current: number;
  max: number;
  color?: string; // Optional custom color class (e.g., "bg-emerald-500")
}

const TaskProgressBar = ({
  taskName,
  current,
  max,
  color = "bg-indigo-600",
}: TaskProgressProps) => {
  // 1. Calculate percentage and clamp between 0-100
  const percentage = Math.min(100, Math.max(0, (current / max) * 100));

  // 2. Format for display (e.g. 1 decimal place if needed, or integers)
  const isComplete = current >= max;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col">
      {/* Label Row */}
      <div className="mb-2 flex items-end justify-between gap-4 px-1">
        <div>
          <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Current Task
          </span>
          <h3 className="mt-1 text-lg leading-none font-semibold text-white">
            {taskName}
          </h3>
        </div>
        <div className="flex flex-col gap-1 text-right">
          <span
            className={`font-mono text-xl font-bold ${isComplete ? "text-emerald-400" : "text-slate-200"}`}
          >
            {Math.floor(current)}
            <span className="mx-1 text-sm text-slate-500">/</span>
            {max}
          </span>
          <div className="font-mono text-xs text-slate-500">
            {percentage.toFixed(0)}% Complete
          </div>
        </div>
      </div>

      <ProgressBar
        color={color}
        height="h-4"
        percentage={percentage}
        isComplete={isComplete}
      />
    </div>
  );
};

export default TaskProgressBar;
