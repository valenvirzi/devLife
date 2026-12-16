import type { MinigameDefinition } from "./pool";
import {
  clampTier,
  wordRainDurationFor,
} from "../../components/minigames/wordRain/score";

/**
 * The minigame registry. Adding a minigame is one definition here plus one
 * component folder (see `components/minigames/components.ts`).
 */

/** Trivial test minigame that proves the pipeline; only drawn with the dev flag. */
export const DEBUG_TAP: MinigameDefinition = {
  id: "debugTap",
  titleKey: "minigames:debugTap.title",
  rulesKey: "minigames:debugTap.rules",
  pools: ["jobTask", "finalProject"],
  durationFor: () => 8000,
  difficultyParams: (difficulty) => ({
    targetTaps: 6 + 2 * Math.max(1, Math.min(3, difficulty)),
  }),
  devOnly: true,
};

export const WORD_RAIN: MinigameDefinition = {
  id: "wordRain",
  titleKey: "minigames:wordRain.title",
  rulesKey: "minigames:wordRain.rules",
  pools: ["finalProject"],
  durationFor: wordRainDurationFor,
  difficultyParams: (difficulty) => ({
    tier: clampTier(difficulty),
  }),
};

export const MINIGAME_DEFINITIONS: readonly MinigameDefinition[] = [
  DEBUG_TAP,
  WORD_RAIN,
];
