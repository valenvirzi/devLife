import { Wind } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  DECOMPRESS_ENERGY_COST,
  DECOMPRESS_FOCUS_GAIN,
} from "../gameEngine/decompress";
import { useGameStore } from "../store/useGameStore";
import { toast } from "../store/useToastStore";

interface DecompressButtonProps {
  compact?: boolean;
}

const DecompressButton = ({ compact = false }: DecompressButtonProps) => {
  const { t } = useTranslation();
  const player = useGameStore((state) => state.player);
  const decompress = useGameStore((state) => state.decompress);

  const canDecompress =
    player.currentEnergy >= DECOMPRESS_ENERGY_COST &&
    player.currentFocus < player.focusMax;

  const handleDecompress = () => {
    const result = decompress();
    if (!result.success) {
      toast.error(t(`errors:${result.error}`));
      return;
    }

    toast.success(
      t("decompress.success", {
        energy: result.energySpent,
        focus: result.focusGained,
      }),
    );
  };

  return (
    <button
      type="button"
      onClick={handleDecompress}
      aria-disabled={!canDecompress}
      className={`border-focus-stat/60 bg-focus-stat/15 text-text flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-all hover:brightness-110 active:scale-[0.99] ${
        canDecompress ? "" : "opacity-65"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div className="bg-focus-stat/20 text-focus-stat flex h-9 w-9 shrink-0 items-center justify-center rounded-md">
          <Wind className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold">{t("decompress.action")}</span>
          {!compact && (
            <span className="text-text-muted text-xs">
              {t("decompress.description")}
            </span>
          )}
        </div>
      </div>
      <span className="bg-background/70 border-border shrink-0 rounded-md border px-2 py-1 text-xs font-semibold whitespace-nowrap">
        {t("decompress.costReward", {
          energy: DECOMPRESS_ENERGY_COST,
          focus: DECOMPRESS_FOCUS_GAIN,
        })}
      </span>
    </button>
  );
};

export default DecompressButton;
