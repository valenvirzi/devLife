import { Power } from "lucide-react";
import { useGameStore } from "../store/useGameStore";

const ResetGameBtn = () => {
  const { resetGame } = useGameStore();
  const handleClick = () => {
    if (
      confirm(
        "Are you sure you want to reset the game\nThis action cannot be undone.\n(Settings and Achievements will be preserved.)",
      )
    ) {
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
      <span>Reset Game</span>
    </button>
  );
};

export default ResetGameBtn;
