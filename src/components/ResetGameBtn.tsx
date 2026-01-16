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
      className="flex cursor-pointer items-center justify-center gap-2 rounded-sm bg-red-400/30 p-4 text-red-400 transition-all hover:bg-red-400/20 active:scale-95"
    >
      <Power size={24} />
      <span>{t("common.resetGame")}</span>
    </button>
  );
};

export default ResetGameBtn;
