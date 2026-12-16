import { bumpRunStat } from "./runStats";
import type { CareerRunState } from "./initialRun";
import { getEffectiveDecompressFocusGain } from "./perks";
import { clampStatValue } from "./playerStatsFunctions";

export const DECOMPRESS_ENERGY_COST = 25;
export const DECOMPRESS_FOCUS_GAIN = 15;

export type DecompressErrorCode =
  | "insufficient_energy"
  | "focus_already_full";

export type DecompressResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      energySpent: number;
      focusGained: number;
    }
  | {
      ok: false;
      error: DecompressErrorCode;
    };

export function decompress<T extends CareerRunState>(
  state: T,
): DecompressResult<T> {
  const { player } = state;

  if (player.currentFocus >= player.focusMax) {
    return { ok: false, error: "focus_already_full" };
  }

  if (player.currentEnergy < DECOMPRESS_ENERGY_COST) {
    return { ok: false, error: "insufficient_energy" };
  }

  const nextEnergy = clampStatValue(
    player.currentEnergy - DECOMPRESS_ENERGY_COST,
    player.energyMax,
  );
  const focusGainAmount = getEffectiveDecompressFocusGain(
    player,
    DECOMPRESS_FOCUS_GAIN,
  );
  const nextFocus = clampStatValue(
    player.currentFocus + focusGainAmount,
    player.focusMax,
  );

  return {
    ok: true,
    state: {
      ...state,
      stats: bumpRunStat(state.stats, "decompressCount"),
      player: {
        ...player,
        currentEnergy: nextEnergy,
        currentFocus: nextFocus,
      },
    },
    energySpent: player.currentEnergy - nextEnergy,
    focusGained: nextFocus - player.currentFocus,
  };
}
