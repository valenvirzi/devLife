import { useTranslation } from "react-i18next";
import type { LucideIcon } from "lucide-react";

const CircularProgressChart = ({
  value,
  projected,
  max,
  color,
  icon: Icon,
  label,
}: {
  value: number;
  projected: number;
  max: number;
  color: string;
  icon: LucideIcon;
  label: string;
}) => {
  const { t } = useTranslation();
  const percentage = (value / max) * 100;
  const projectedPercentage = (projected / max) * 100;
  const circumference = 2 * Math.PI * 45;
  const projectedStrokeDashoffset =
    circumference - (projectedPercentage / 100) * circumference;

  // Determine if projected is positive or negative change
  const isPositive = projected >= value;
  const change = projected - value;
  const changeSign = change == 0 ? "" : change > 0 ? "▲" : "▼";

  return (
    <div className="flex flex-col items-center gap-1 rounded p-2">
      <div className="relative h-36 w-36">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
          {/* Background */}
          <circle
            cx="50"
            cy="50"
            r="41"
            fill="none"
            stroke="black"
            strokeWidth="16"
            className="text-muted/30 opacity-15"
          />
          {/* Outer */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeDasharray={circumference}
            strokeDashoffset={projectedStrokeDashoffset}
            strokeLinecap="round"
            className={`transition-all duration-500 ${color} opacity-30`}
          />
          {/* Inner */}
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeDasharray={2 * Math.PI * 38}
            strokeDashoffset={
              2 * Math.PI * 38 - (percentage / 100) * (2 * Math.PI * 38)
            }
            strokeLinecap="round"
            className={`transition-all duration-500 ${color}`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <Icon className={color} />
          <span className={"text-lg font-bold"}>{Math.round(percentage)}%</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-md font-medium">{t(`stats.${label}`)}</p>
        <p className="text-sm opacity-70">
          {value} / {max}
        </p>
        <p
          className={`mt-1 text-xs font-medium ${change == 0 ? "text-white" : isPositive ? "text-green-500" : "text-red-500"}`}
        >
          {t("common.nextWeek")}: {Math.round(projectedPercentage)}% (
          {changeSign}
          {change < 0 ? change.toString().substring(1) : change})
        </p>
      </div>
    </div>
  );
};

export default CircularProgressChart;
