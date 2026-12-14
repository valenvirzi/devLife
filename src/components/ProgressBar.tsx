interface ProgressBarProps {
  current: number;
  max: number;
  color: string;
  height?: string;
  isComplete?: boolean;
}

function ProgressBar({
  current,
  max,
  color,
  height = "h-3",
  isComplete = false,
}: ProgressBarProps) {
  const percentage = Math.min(100, Math.max(0, (current / max) * 100));

  return (
    <>
      {/* Bar Track */}
      <div
        className={`ui-progress-track relative overflow-hidden ${height}`}
      >
        {/* Background Pattern (Optional 'Stripes' for flavor) */}
        <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,var(--color-text)_25%,var(--color-text)_50%,transparent_50%,transparent_75%,var(--color-text)_75%,var(--color-text))] bg-[length:20px_20px] opacity-[0.07]" />

        {/* Fill Bar */}
        <div
          className={`h-full ${isComplete ? "bg-success" : color} relative transition-all duration-300 ease-out`}
          style={{ width: `${percentage}%` }}
        >
          {/* Inner Glow / Highlight */}
          <div className="absolute top-0 right-0 left-0 h-[1px] bg-white/30" />

          {/* Leading Edge Glow */}
          <div className="absolute top-0 right-0 bottom-0 w-2 bg-white/20 blur-[2px]" />
        </div>
      </div>
    </>
  );
}

export default ProgressBar;
