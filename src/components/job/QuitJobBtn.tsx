import { useState } from "react";
import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import { ConfirmModal } from "../modals";

const QuitJobBtn = () => {
  const { t } = useTranslation();
  const { quitJob } = useGameStore();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleConfirmQuit = () => {
    setIsConfirmOpen(false);
    const result = quitJob();
    if (result.success) {
      toast.success(t("jobs:jobs.quit"));
    } else {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
    }
  };

  const handleCancelQuit = () => {
    setIsConfirmOpen(false);
    toast.info(t("jobs:jobs.quitCancelled"));
  };

  return (
    <>
      <button
        className="border-error text-error bg-error/20 flex cursor-pointer items-center justify-center gap-1 rounded-sm border p-1"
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
