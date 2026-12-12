import { useState } from "react";
import { Power } from "lucide-react";
import { useGameStore } from "../../store/useGameStore";
import { useTranslation } from "react-i18next";
import { toast } from "../../store/useToastStore";
import { ConfirmModal } from "../modals";

const ResetGameBtn = () => {
  const { t } = useTranslation();
  const { resetGame } = useGameStore();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleConfirmReset = () => {
    setIsConfirmOpen(false);
    resetGame();
    toast.success(t("common.resetGameSuccess"));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsConfirmOpen(true)}
        className="bg-error/30 text-error hover:bg-error/20 flex cursor-pointer items-center justify-center gap-2 rounded-sm p-4 transition-all active:scale-95"
      >
        <Power className="h-6 w-6" />
        <span>{t("common.resetGame")}</span>
      </button>
      <ConfirmModal
        isOpen={isConfirmOpen}
        title={t("common.resetGameTitle")}
        message={t("common.resetGameConfirm")}
        confirmLabel={t("common.resetGame")}
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </>
  );
};

export default ResetGameBtn;
