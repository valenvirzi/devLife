import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import type { WeekRecap } from "../../gameEngine/advanceWeek";
import {
  buildCashWaterfall,
  positionWaterfallStep,
  type CashWaterfallStep,
} from "../../week/weekPresentation";
import { useReducedMotion } from "../motion/useReducedMotion";
import { formatSignedCurrency } from "./weekFormat";

interface CashWaterfallProps {
  recap: Pick<
    WeekRecap,
    "salary" | "sideHustleIncome" | "baseExpenses" | "weeklyUpkeep"
  >;
}

/** Each step starts after the one before it (GDD 05 · cash waterfall). */
const STEP_DELAY_S = 0.12;
const BAR_SECONDS = 0.36;
const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;

function stepTone(step: CashWaterfallStep): { bar: string; text: string } {
  if (step.kind === "up") return { bar: "bg-money", text: "text-money" };
  if (step.kind === "down") return { bar: "bg-error", text: "text-error" };
  return step.to >= 0
    ? { bar: "bg-money", text: "text-money" }
    : { bar: "bg-error", text: "text-error" };
}

/**
 * The warning modal's cash breakdown as an animated waterfall: income climbs,
 * expenses and upkeep fall, and the net closes the column.
 */
export default function CashWaterfall({ recap }: CashWaterfallProps) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const waterfall = buildCashWaterfall(recap);

  const labelFor: Record<CashWaterfallStep["key"], string> = {
    income: t("weekRecap.salary"),
    expenses: t("weeklyOutlook.livingExpenses"),
    upkeep: t("weekRecap.upkeep"),
    net: t("weekRecap.netCash"),
  };

  const valueFor = (step: CashWaterfallStep): string => {
    if (step.kind === "up") return `+$${step.amount}`;
    if (step.kind === "down") return `-$${step.amount}`;
    return formatSignedCurrency(step.to);
  };

  return (
    <section
      aria-label={t("weekRecap.waterfallTitle")}
      className="ui-surface flex flex-col gap-2 p-3 text-xs"
    >
      <h3 className="text-text-muted font-semibold tracking-wider uppercase">
        {t("weekRecap.waterfallTitle")}
      </h3>
      {waterfall.steps.map((step, index) => {
        const { leftPct, widthPct } = positionWaterfallStep(
          step,
          waterfall.min,
          waterfall.max,
        );
        const tone = stepTone(step);
        return (
          <div
            key={step.key}
            className="grid grid-cols-[6.5rem_1fr_4.5rem] items-center gap-2"
          >
            <span className="text-text-muted truncate">{labelFor[step.key]}</span>
            <div className="ui-progress-track relative h-3 overflow-hidden">
              <motion.div
                className={`absolute inset-y-0 rounded-sm ${tone.bar}`}
                style={{ left: `${leftPct}%` }}
                initial={reduceMotion ? false : { width: 0 }}
                animate={{ width: `${widthPct}%` }}
                transition={{
                  duration: reduceMotion ? 0 : BAR_SECONDS,
                  delay: reduceMotion ? 0 : index * STEP_DELAY_S,
                  ease: EASE_OUT,
                }}
              />
            </div>
            <span className={`text-right font-semibold tabular-nums ${tone.text}`}>
              {valueFor(step)}
            </span>
          </div>
        );
      })}
    </section>
  );
}
