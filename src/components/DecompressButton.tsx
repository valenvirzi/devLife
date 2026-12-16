import { Wind } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  DECOMPRESS_ENERGY_COST,
  DECOMPRESS_FOCUS_GAIN,
} from "../gameEngine/decompress";
import { useGameStore } from "../store/useGameStore";
import { Pressable } from "./motion/Pressable";
import { useSuccessPulse } from "./motion/useSuccessPulse";

interface DecompressButtonProps {
  compact?: boolean;
}

const DecompressButton = ({ compact = false }: DecompressButtonProps) => {
  const { t } = useTranslation();
  const player = useGameStore((state) => state.player);
  const decompress = useGameStore((state) => state.decompress);

  const [pulse, pulseDecompress] = useSuccessPulse();

  // Disabled-with-reason (GDD 05): the button says why it is unavailable.
  const focusFull = player.currentFocus >= player.focusMax;
  const energyShort = player.currentEnergy < DECOMPRESS_ENERGY_COST;
  const blockedReason = focusFull
    ? t("decompress.focusFull")
    : energyShort
      ? t("decompress.needsEnergy", { cost: DECOMPRESS_ENERGY_COST })
      : null;

  const handleDecompress = () => {
    const result = decompress();
    if (result.success) pulseDecompress();
  };

  return (
    <Pressable
      type="button"
      data-tour="decompress"
      onClick={handleDecompress}
      disabled={blockedReason !== null}
      pulseKey={pulse}
      className={`ui-button-secondary border-focus-stat flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left ${
        blockedReason ? "" : "cursor-pointer"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div className="bg-focus-stat/15 text-focus-stat flex h-9 w-9 shrink-0 items-center justify-center rounded-md">
          <Wind className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold">{t("decompress.action")}</span>
          {!compact && (
            <span
              className={blockedReason ? "text-warning text-xs font-semibold" : "text-text text-xs"}
            >
              {blockedReason ?? t("decompress.description")}
            </span>
          )}
        </div>
      </div>
      <span className="ui-surface min-w-0 px-2 py-1 text-right text-xs font-semibold">
        {compact && blockedReason
          ? blockedReason
          : t("decompress.costReward", {
              energy: DECOMPRESS_ENERGY_COST,
              focus: DECOMPRESS_FOCUS_GAIN,
            })}
      </span>
    </Pressable>
  );
};

export default DecompressButton;
