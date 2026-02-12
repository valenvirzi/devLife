import { useTranslation } from "react-i18next";
import ProgressBar from "./ProgressBar";
import type { LucideIcon } from "lucide-react";

interface ProgressBarStatSectionProps {
  title: string;
  current: number;
  max: number;
  icon: LucideIcon;
  color: string;
  height?: string;
}

const ProgressBarStatSection = ({
  title,
  current,
  max,
  icon: Icon,
  color,
  height = "h-4",
}: ProgressBarStatSectionProps) => {
  const { t } = useTranslation();
  return (
    <article
      className={`border-${color} relative mt-2 w-full rounded-lg border p-4 pt-2`}
    >
      <div className="bg-background absolute -top-3 left-2 flex items-center gap-2 px-2 font-semibold">
        <Icon className="h-4 w-4" />
        <span>{t(`stats.${title}`)}</span>
      </div>
      <div className="flex flex-col">
        <div className="flex items-baseline gap-0.5 self-end">
          <span className="text-base font-semibold">{current}</span>
          <span className="text-text-muted text-xs">/{max}</span>
        </div>
        <ProgressBar
          color={`bg-${color}`}
          height={height}
          current={current}
          max={max}
        />
      </div>
    </article>
  );
};

export default ProgressBarStatSection;
