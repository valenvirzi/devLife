import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";

const QuitJobBtn = () => {
  const { t } = useTranslation();
  const { quitJob } = useGameStore();

  const handleQuitJob = () => {
    if (!confirm(t("Are you sure you want to quit your current job?"))) {
      toast.info(t("jobs:jobs.quitCancelled"));
      return;
    }

    const result = quitJob();
    if (result.success) {
      toast.success(t("jobs:jobs.quit"));
    } else {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
    }
  };

  return (
    <button
      className="border-error text-error bg-error/20 flex cursor-pointer items-center justify-center gap-1 rounded-sm border p-1"
      onClick={handleQuitJob}
      type="button"
    >
      <Ban className="h-4 w-4" />
      <span className="text-xs">{t("jobs:jobs.quitJob")}</span>
    </button>
  );
};

export default QuitJobBtn;
