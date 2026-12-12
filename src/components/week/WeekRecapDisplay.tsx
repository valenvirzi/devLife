import {
  AlertTriangle,
  Brain,
  Briefcase,
  Info,
  X,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { WeekRecapAlert } from "../../gameEngine/advanceWeek";
import { useGameStore } from "../../store/useGameStore";
import { Modal } from "../modals";

function formatSignedCurrency(amount: number): string {
  if (amount > 0) return `+$${amount}`;
  if (amount < 0) return `-$${Math.abs(amount)}`;
  return "$0";
}

function formatSignedNumber(value: number): string {
  if (value > 0) return `+${value}`;
  return `${value}`;
}

function getAlertClasses(severity: WeekRecapAlert["severity"]): string {
  switch (severity) {
    case "danger":
      return "border-error/60 bg-error/15 text-text";
    case "warning":
      return "border-warning/60 bg-warning/15 text-text";
    default:
      return "border-accent/60 bg-accent/15 text-text";
  }
}

const WeekRecapDisplay = () => {
  const { t } = useTranslation();
  const lastWeekRecap = useGameStore((state) => state.lastWeekRecap);
  const dismissWeekRecap = useGameStore((state) => state.dismissWeekRecap);
  const hasPendingEvent = useGameStore(
    (state) => state.randomEvents.pendingEvent !== null,
  );
  const hasActiveScorecard = useGameStore(
    (state) => state.activeScorecard !== null,
  );

  if (!lastWeekRecap || hasActiveScorecard) {
    return null;
  }

  const {
    week,
    salary,
    baseExpenses,
    weeklyUpkeep,
    totalExpenses,
    netCashChange,
    energyDelta,
    focusDelta,
    jobFocusStress,
    expiredOffersCount,
    alerts,
    requiresModal,
  } = lastWeekRecap;

  if (requiresModal) {
    if (hasPendingEvent) {
      return null;
    }
    return (
      <Modal
        isOpen={true}
        onClose={dismissWeekRecap}
        title={t("weekRecap.alertTitle", { week })}
        size="md"
      >
        <div className="flex flex-col gap-3">
          {alerts.length > 0 && (
            <div className="flex flex-col gap-2">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`flex items-start gap-2.5 rounded-md border p-3 ${getAlertClasses(alert.severity)}`}
                >
                  {alert.severity === "info" ? (
                    <Info className="text-accent mt-0.5 h-5 w-5 shrink-0" />
                  ) : (
                    <AlertTriangle
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        alert.severity === "danger"
                          ? "text-error"
                          : "text-warning"
                      }`}
                    />
                  )}
                  <div className="flex flex-col gap-0.5 text-sm">
                    <span className="font-bold">
                      {t(alert.titleKey, alert.params)}
                    </span>
                    <p className="text-text-muted text-xs">
                      {t(alert.messageKey, alert.params)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="bg-background/60 border-border flex flex-col gap-2 rounded-md border p-3 text-sm">
            {salary > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-text-muted">{t("weekRecap.salary")}</span>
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
                <span className="text-text-muted">{t("weekRecap.upkeep")}</span>
                <span className="text-error font-semibold">
                  -${weeklyUpkeep}
                </span>
              </div>
            )}
            <hr className="border-border" />
            <div className="flex items-center justify-between font-bold">
              <span>{t("weekRecap.netCash")}</span>
              <span
                className={netCashChange >= 0 ? "text-money" : "text-error"}
              >
                {formatSignedCurrency(netCashChange)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-background/60 border-border flex items-center justify-between rounded-md border px-3 py-2">
              <span className="text-energy-stat flex items-center gap-1 font-semibold">
                <Zap className="h-3.5 w-3.5" />
                {t("stats.energy")}
              </span>
              <span className="font-bold">
                {formatSignedNumber(energyDelta)}
              </span>
            </div>
            <div className="bg-background/60 border-border flex items-center justify-between rounded-md border px-3 py-2">
              <span className="text-focus-stat flex items-center gap-1 font-semibold">
                <Brain className="h-3.5 w-3.5" />
                {t("stats.focus")}
              </span>
              <span
                className={`font-bold ${focusDelta < 0 ? "text-error" : ""}`}
              >
                {formatSignedNumber(focusDelta)}
              </span>
            </div>
          </div>

          {expiredOffersCount > 0 && (
            <div className="text-text-muted flex items-center gap-1.5 text-xs">
              <Briefcase className="h-3.5 w-3.5 shrink-0" />
              <span>
                {t("weekRecap.expiredOffers", { count: expiredOffersCount })}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={dismissWeekRecap}
            className="bg-button text-button-text mt-1 w-full cursor-pointer rounded-md px-4 py-2.5 text-sm font-bold transition-all hover:brightness-110 active:scale-[0.99]"
          >
            {t("common.continue")}
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-surface border-border border-b px-5 py-2.5 text-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-text font-bold">
            {t("weekRecap.title", { week })}
          </span>

          <span className="flex items-center gap-1.5">
            {salary > 0 && (
              <span className="text-money font-semibold">+${salary}</span>
            )}
            <span className="text-error font-semibold">-${totalExpenses}</span>
            <span
              className={`font-bold ${
                netCashChange >= 0 ? "text-money" : "text-error"
              }`}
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
          className="text-text-muted hover:text-text shrink-0 cursor-pointer rounded p-0.5 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default WeekRecapDisplay;
