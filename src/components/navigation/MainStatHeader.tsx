import type { LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import ProgressBar from "../ProgressBar";
import { AnimatedNumber } from "../motion/AnimatedNumber";
import { useFeedbackAnchor } from "../../feedback/useFeedbackAnchor";

interface MainStatHeaderProps {
  border: string;
  bg: string;
  text: string;
  icon: LucideIcon;
  current: number;
  max: number;
  recovery: number;
  stress?: number;
  /** Floater anchor for this stat (FEEDBACK_ANCHORS.energy or .focus). */
  anchorId: string;
  /** Jump to the value with no tween (fast advance). */
  instant?: boolean;
}

export default function MainStatHeader({
  border,
  bg,
  text,
  icon: Icon,
  current,
  max,
  recovery,
  stress = 0,
  anchorId,
  instant = false,
}: MainStatHeaderProps) {
  const { t } = useTranslation();
  const barAnchorRef = useFeedbackAnchor<HTMLDivElement>(anchorId);
  const netRate = recovery - stress;
  const formattedRate = netRate >= 0 ? `+${netRate}` : `${netRate}`;
  const rateColorClass =
    netRate < 0
      ? "text-error"
      : stress > 0 && netRate === 0
        ? "text-warning"
        : "";

  return (
    <div className="flex items-center gap-2 px-5">
      <article
        className={`${border} flex w-full items-center gap-2 rounded-full border p-1 px-2`}
      >
        <div className="bg-background flex items-center gap-2 font-semibold">
          <Icon className={`h-5 w-5 ${text}`} />
        </div>
        <div ref={barAnchorRef} className="relative flex w-full flex-col">
          <div
            className={`bg-background absolute top-1.5 z-10 flex h-5.5 items-center gap-0.5 self-end overflow-hidden rounded px-1 text-xs ${border} border`}
          >
            <span className="text-base font-semibold">
              <AnimatedNumber value={current} instant={instant} />
            </span>
            <span className="text-text-muted">/{max}</span>
          </div>
          <ProgressBar
            color={bg}
            height="h-4"
            current={current}
            max={max}
            instant={instant}
          />
        </div>
      </article>
      <article
        className={`${border} relative flex items-center justify-center self-stretch rounded-full border p-1 px-2`}
        title={stress > 0 ? `+${recovery} - ${stress}` : undefined}
      >
        <div className="flex items-center justify-center text-xs whitespace-nowrap">
          <span className={`font-semibold ${rateColorClass}`}>
            {formattedRate}
          </span>
          <span className="text-text-muted">/{t("common.weekShort")}</span>
        </div>
      </article>
    </div>
  );
}
