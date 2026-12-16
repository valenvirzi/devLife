import { Award, Briefcase, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import { Modal } from "../modals";

const ConversionOfferModal = () => {
  const { t } = useTranslation();
  const pendingConversionOffer = useGameStore(
    (state) => state.pendingConversionOffer,
  );
  const lastWeekRecap = useGameStore((state) => state.lastWeekRecap);
  const hasPendingEvent = useGameStore(
    (state) => state.randomEvents.pendingEvent !== null,
  );
  const hasActiveScorecard = useGameStore(
    (state) => state.activeScorecard !== null,
  );
  const acceptConversionOffer = useGameStore(
    (state) => state.acceptConversionOffer,
  );
  const declineConversionOffer = useGameStore(
    (state) => state.declineConversionOffer,
  );

  // Wait for any Career Scorecard, pending Random Event, or urgent WeekRecap modal to be dismissed first so modals never stack
  const isOpen =
    !!pendingConversionOffer &&
    !hasActiveScorecard &&
    !hasPendingEvent &&
    !lastWeekRecap?.requiresModal;
  if (!pendingConversionOffer || !isOpen) {
    return null;
  }

  const { offeredJob, fromSeniorityLevel, company, salaryRaise } =
    pendingConversionOffer;

  const handleAccept = () => {
    const result = acceptConversionOffer();
    if (result.success) {
      toast.success(
        t("jobs:conversion.acceptedToast", {
          seniority: t(`jobs:templates.levels.${offeredJob.seniorityLevel}`, {
            defaultValue: offeredJob.seniorityLevel,
          }),
          title: offeredJob.titleKey
            ? t(offeredJob.titleKey, {
                ...offeredJob.titleParams,
                defaultValue: offeredJob.title,
              })
            : offeredJob.title,
          company,
        }),
      );
    }
  };

  const handleDecline = () => {
    const result = declineConversionOffer();
    if (result.success) {
      toast.info(t("jobs:conversion.declinedToast", { company }));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleDecline}
      title={t("jobs:conversion.modalTitle")}
      closeOnBackdropClick={false}
      size="sm"
    >
      <div className="flex flex-col gap-3">
        <div className="border-success/50 bg-success/15 flex items-start gap-2.5 rounded-md border p-3">
          <Award className="text-success mt-0.5 h-5 w-5 shrink-0" />
          <p className="text-text text-sm">
            {t("jobs:conversion.modalMessage", {
              company,
              fromSeniority: t(`jobs:templates.levels.${fromSeniorityLevel}`, {
                defaultValue: fromSeniorityLevel,
              }),
              nextSeniority: t(
                `jobs:templates.levels.${offeredJob.seniorityLevel}`,
                { defaultValue: offeredJob.seniorityLevel },
              ),
              nextTitle: offeredJob.titleKey
                ? t(offeredJob.titleKey, {
                    ...offeredJob.titleParams,
                    defaultValue: offeredJob.title,
                  })
                : offeredJob.title,
            })}
          </p>
        </div>

        <div className="ui-surface flex flex-col gap-2 p-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-text-muted flex items-center gap-1.5">
              <Briefcase className="h-4 w-4" />
              {t(`jobs:templates.levels.${offeredJob.seniorityLevel}`, {
                defaultValue: offeredJob.seniorityLevel,
              })}
            </span>
            <span className="text-text font-bold">
              {offeredJob.titleKey
                ? t(offeredJob.titleKey, {
                    ...offeredJob.titleParams,
                    defaultValue: offeredJob.title,
                  })
                : offeredJob.title}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-text-muted">{t("jobs:jobs.salary")}</span>
            <span className="text-money font-bold">
              ${offeredJob.salary}/{t("common.week")}
              {salaryRaise > 0 && (
                <span className="text-success ml-1 text-xs">
                  (+${salaryRaise})
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-text-muted flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {t("jobs:jobs.contract")}
            </span>
            <span className="font-semibold">
              {offeredJob.duration
                ? t("jobs:jobs.contractWeeks", { weeks: offeredJob.duration })
                : t("jobs:jobs.indefinite")}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleDecline}
            className="ui-button-secondary cursor-pointer px-4 py-2 text-sm font-semibold"
          >
            {t("jobs:conversion.declineButton")}
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="ui-button-success cursor-pointer px-4 py-2 text-sm font-semibold"
          >
            {t("jobs:conversion.acceptButton")}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConversionOfferModal;
