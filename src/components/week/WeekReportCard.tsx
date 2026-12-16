import { motion } from "motion/react";
import { Brain, Briefcase, X, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { WeekRecap } from "../../gameEngine/advanceWeek";
import { dismissWeekRecap, expandWeekReport } from "../../week/weekSequence";
import { useReducedMotion } from "../motion/useReducedMotion";
import { formatSignedCurrency, formatSignedNumber } from "./weekFormat";

const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;

interface WeekReportProps {
  recap: WeekRecap;
}

/**
 * The compact report for a routine week (GDD 05). It slides in under the
 * header, is not blocking, and collapses to a chip after four seconds.
 */
export function WeekReportCard({ recap }: WeekReportProps) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const {
    week,
    salary,
    sideHustleIncome,
    totalExpenses,
    netCashChange,
    energyDelta,
    focusDelta,
    jobFocusStress,
    expiredOffersCount,
  } = recap;
  const income = salary + (sideHustleIncome ?? 0);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={reduceMotion ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className="bg-surface border-border border-b px-5 py-2.5 text-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-text font-bold">{t("weekRecap.title", { week })}</span>

          <span className="flex items-center gap-1.5">
            {income > 0 && <span className="text-money font-semibold">+${income}</span>}
            <span className="text-error font-semibold">-${totalExpenses}</span>
            <span
              className={`font-bold ${netCashChange >= 0 ? "text-money" : "text-error"}`}
            >
              ({formatSignedCurrency(netCashChange)})
            </span>
          </span>

          <span className="text-energy-stat flex items-center gap-0.5 font-semibold">
            <Zap className="h-3.5 w-3.5" />
            {formatSignedNumber(energyDelta)}
          </span>

          <span
            className={`flex items-center gap-0.5 font-semibold ${
              focusDelta < 0 ? "text-error" : "text-focus-stat"
            }`}
            title={
              jobFocusStress > 0
                ? `${t("weeklyOutlook.jobStress")}: -${jobFocusStress}`
                : undefined
            }
          >
            <Brain className="h-3.5 w-3.5" />
            {formatSignedNumber(focusDelta)}
          </span>

          {expiredOffersCount > 0 && (
            <span className="text-text-muted flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5" />
              {t("weekRecap.expiredOffers", { count: expiredOffersCount })}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={dismissWeekRecap}
          aria-label={t("weekRecap.dismiss")}
          className="text-text-muted hover:text-text flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
}

/** The collapsed report: one tappable line that re-opens the card. */
export function WeekReportChip({ recap }: WeekReportProps) {
  const { t } = useTranslation();
  const { week, netCashChange, energyDelta, focusDelta } = recap;
  const netText = formatSignedCurrency(netCashChange);

  return (
    <div className="flex items-center justify-center gap-2 px-5 py-1.5 text-xs">
      <button
        type="button"
        onClick={expandWeekReport}
        aria-label={t("weekRecap.showReport", { week })}
        title={t("weekRecap.chipSummary", {
          week,
          net: netText,
          energy: formatSignedNumber(energyDelta),
          focus: formatSignedNumber(focusDelta),
        })}
        className="ui-surface inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 py-1 font-semibold"
      >
        <span className="text-text">
          {t("common.week")} {week}
        </span>
        <span className={netCashChange >= 0 ? "text-money" : "text-error"}>{netText}</span>
        <span className="text-energy-stat flex items-center gap-0.5">
          <Zap className="h-3 w-3" />
          {formatSignedNumber(energyDelta)}
        </span>
        <span
          className={`flex items-center gap-0.5 ${focusDelta < 0 ? "text-error" : "text-focus-stat"}`}
        >
          <Brain className="h-3 w-3" />
          {formatSignedNumber(focusDelta)}
        </span>
      </button>
      <button
        type="button"
        onClick={dismissWeekRecap}
        aria-label={t("weekRecap.dismiss")}
        className="text-text-muted hover:text-text flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
