import { useState } from "react";
import { Power } from "lucide-react";
import { useGameStore } from "../../store/useGameStore";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "../modals";

const ResetGameBtn = () => {
  const { t } = useTranslation();
  const { resetGame } = useGameStore();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleConfirmReset = () => {
    setIsConfirmOpen(false);
    resetGame();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsConfirmOpen(true)}
        className="ui-button-danger flex min-h-11 cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
      >
        <Power className="h-5 w-5 shrink-0" aria-hidden="true" />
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
