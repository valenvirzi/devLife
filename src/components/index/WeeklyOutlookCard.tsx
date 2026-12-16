import { useState } from "react";
import { Brain, ChevronDown, ChevronUp, DollarSign, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { calculateWeeklyExpenseBreakdown } from "../../gameEngine/advanceWeek";
import {
  getEffectiveJobFocusStress,
  getEffectiveWeeklySalary,
} from "../../gameEngine/perks";
import { useGameStore } from "../../store/useGameStore";
import DecompressButton from "../DecompressButton";

const WeeklyOutlookCard = () => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const player = useGameStore((state) => state.player);
  const currentJob = useGameStore((state) => state.currentJob);
  const activeModifiers = useGameStore((state) => state.activeModifiers);

  const { baseExpenses, weeklyUpkeep, totalExpenses } =
    calculateWeeklyExpenseBreakdown(player);
  const salary = getEffectiveWeeklySalary(player, currentJob);
  const netCash = salary - totalExpenses;
  const jobFocusStress = getEffectiveJobFocusStress(
    player,
    currentJob,
    activeModifiers,
  );
  const netFocus = player.focusRecovery - jobFocusStress;

  return (
    <section className="ui-card flex flex-col gap-3 p-3.5">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-left"
      >
        <h2 className="text-text-muted text-xs font-semibold tracking-wider uppercase">
          {t("weeklyOutlook.title")}
        </h2>
        <span className="flex items-center gap-1.5">
          <span
            className={`text-xs font-bold tabular-nums ${
              netCash >= 0 ? "text-money" : "text-error"
            }`}
          >
            {t("weeklyOutlook.net")}:{" "}
            {netCash >= 0 ? `+$${netCash}` : `-$${Math.abs(netCash)}`}/
            {t("common.weekShort")}
          </span>
          {expanded ? (
            <ChevronUp
              className="text-text-muted h-4 w-4 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="text-text-muted h-4 w-4 shrink-0"
              aria-hidden="true"
            />
          )}
        </span>
      </button>

      {expanded && (
        <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="ui-surface flex flex-col gap-1.5 p-2.5">
          <div className="text-text-muted flex items-center gap-1 font-semibold uppercase">
            <DollarSign className="text-money h-3.5 w-3.5" />
            <span>{t("weeklyOutlook.cashflow")}</span>
          </div>
          {salary > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-text-muted">
                {t("weeklyOutlook.salary")}
              </span>
              <span className="text-money font-semibold">+${salary}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-text-muted">
              {t("weeklyOutlook.livingExpenses")}
            </span>
            <span className="text-error font-semibold">-${baseExpenses}</span>
          </div>
          {weeklyUpkeep > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-text-muted">
                {t("weeklyOutlook.weeklyUpkeep")}
              </span>
              <span className="text-error font-semibold">-${weeklyUpkeep}</span>
            </div>
          )}
        </div>

        <div className="ui-surface flex flex-col gap-1.5 p-2.5">
          <div className="text-text-muted font-semibold uppercase">
            {t("weeklyOutlook.vitalRates")}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-energy-stat flex items-center gap-1 font-medium">
              <Zap className="h-3.5 w-3.5" />
              {t("stats.energy")}
            </span>
            <span className="font-semibold">
              +{player.energyRecovery}/{t("common.weekShort")}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-focus-stat flex items-center gap-1 font-medium">
              <Brain className="h-3.5 w-3.5" />
              {jobFocusStress > 0
                ? t("weeklyOutlook.netFocus")
                : t("stats.focus")}
            </span>
            <span
              className={`font-semibold ${
                netFocus < 0
                  ? "text-error"
                  : jobFocusStress > 0 && netFocus === 0
                    ? "text-warning"
                    : ""
              }`}
            >
              {netFocus >= 0 ? `+${netFocus}` : netFocus}/
              {t("common.weekShort")}
            </span>
          </div>
          {jobFocusStress > 0 && (
            <div className="text-text-muted flex items-center justify-between text-[11px]">
              <span>{t("weeklyOutlook.jobStress")}</span>
              <span className="text-error font-medium">
                +{player.focusRecovery} - {jobFocusStress}
              </span>
            </div>
          )}
        </div>
        </div>
      )}

      <DecompressButton />
    </section>
  );
};

export default WeeklyOutlookCard;
