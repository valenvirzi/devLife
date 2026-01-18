import { Power } from "lucide-react";
import { useGameStore } from "../store/useGameStore";
import { t } from "i18next";

const ResetGameBtn = () => {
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
      <Power size={24} />
      <span>{t("common.resetGame")}</span>
    </button>
  );
};

export default ResetGameBtn;
