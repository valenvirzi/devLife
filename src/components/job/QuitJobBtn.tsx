import { useState } from "react";
import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { ConfirmModal } from "../modals";

const QuitJobBtn = () => {
  const { t } = useTranslation();
  const { quitJob } = useGameStore();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleConfirmQuit = () => {
    setIsConfirmOpen(false);
    quitJob();
  };

  const handleCancelQuit = () => {
    setIsConfirmOpen(false);
  };

  return (
    <>
      <button
        className="ui-button-danger flex cursor-pointer items-center justify-center gap-1 p-1"
        onClick={() => setIsConfirmOpen(true)}
        type="button"
      >
        <Ban className="h-4 w-4" />
        <span className="text-xs">{t("jobs:jobs.quitJob")}</span>
      </button>
      <ConfirmModal
        isOpen={isConfirmOpen}
        title={t("jobs:jobs.quitJobTitle")}
        message={t("jobs:jobs.quitJobConfirm")}
        confirmLabel={t("jobs:jobs.quitJob")}
        variant="danger"
        onConfirm={handleConfirmQuit}
        onCancel={handleCancelQuit}
      />
    </>
  );
};

export default QuitJobBtn;
