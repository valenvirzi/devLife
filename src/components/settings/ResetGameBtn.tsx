import { Power } from "lucide-react";
import { useGameStore } from "../../store/useGameStore";
import { useTranslation } from "react-i18next";

const ResetGameBtn = () => {
  const { t } = useTranslation();
  const { resetGame } = useGameStore();
  const handleClick = () => {
    if (confirm(t("common.resetGameConfirm"))) {
      resetGame();
    }
  };
  return (
    <button
      type="button"
      onClick={handleClick}
      className="bg-error/30 text-error hover:bg-error/20 flex cursor-pointer items-center justify-center gap-2 rounded-sm p-4 transition-all active:scale-95"
    >
      <Power className="h-6 w-6" />
      <span>{t("common.resetGame")}</span>
    </button>
  );
};

export default ResetGameBtn;
