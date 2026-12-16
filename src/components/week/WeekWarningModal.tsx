import { AlertTriangle, Briefcase, Brain, Info, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { WeekRecap, WeekRecapAlert } from "../../gameEngine/advanceWeek";
import { dismissWeekRecap } from "../../week/weekSequence";
import { Modal } from "../modals";
import CashWaterfall from "./CashWaterfall";
import WeekRecoveryOptions from "./WeekRecoveryOptions";
import { formatSignedNumber } from "./weekFormat";

function getAlertCardClasses(severity: WeekRecapAlert["severity"]): string {
  switch (severity) {
    case "danger":
      return "border-error/60 bg-error/15 text-text";
    case "warning":
      return "border-warning/60 bg-warning/15 text-text";
    default:
      return "border-accent/60 bg-accent/15 text-text";
  }
}

interface WeekWarningModalProps {
  recap: WeekRecap;
}

/**
 * The blocking warning week (GDD 05 · Week transition): stacked alert cards,
 * the animated cash waterfall, the Energy and Focus deltas, and the recovery
 * options. It stays until dismissed, and Escape or the close button do the same.
 */
export default function WeekWarningModal({ recap }: WeekWarningModalProps) {
  const { t } = useTranslation();
  const { week, energyDelta, focusDelta, expiredOffersCount, alerts } = recap;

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
                className={`flex items-start gap-2.5 rounded-md border p-3 ${getAlertCardClasses(alert.severity)}`}
              >
                {alert.severity === "info" ? (
                  <Info className="text-accent mt-0.5 h-5 w-5 shrink-0" />
                ) : (
                  <AlertTriangle
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      alert.severity === "danger" ? "text-error" : "text-warning"
                    }`}
                  />
                )}
                <div className="flex flex-col gap-0.5 text-sm">
                  <span className="font-bold">{t(alert.titleKey, alert.params)}</span>
                  <p className="text-text text-xs">{t(alert.messageKey, alert.params)}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <CashWaterfall recap={recap} />

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="ui-surface flex items-center justify-between px-3 py-2">
            <span className="text-energy-stat flex items-center gap-1 font-semibold">
              <Zap className="h-3.5 w-3.5" />
              {t("stats.energy")}
            </span>
            <span className="font-bold">{formatSignedNumber(energyDelta)}</span>
          </div>
          <div className="ui-surface flex items-center justify-between px-3 py-2">
            <span className="text-focus-stat flex items-center gap-1 font-semibold">
              <Brain className="h-3.5 w-3.5" />
              {t("stats.focus")}
            </span>
            <span className={`font-bold ${focusDelta < 0 ? "text-error" : ""}`}>
              {formatSignedNumber(focusDelta)}
            </span>
          </div>
        </div>

        {expiredOffersCount > 0 && (
          <div className="text-text-muted flex items-center gap-1.5 text-xs">
            <Briefcase className="h-3.5 w-3.5 shrink-0" />
            <span>{t("weekRecap.expiredOffers", { count: expiredOffersCount })}</span>
          </div>
        )}

        <WeekRecoveryOptions />

        <button
          type="button"
          onClick={dismissWeekRecap}
          className="ui-button-primary mt-1 w-full cursor-pointer px-4 py-2.5 text-sm font-bold"
        >
          {t("common.continue")}
        </button>
      </div>
    </Modal>
  );
}
