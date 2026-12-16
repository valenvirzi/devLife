import type { MinigameDefinition } from "./pool";
import { getBugSquashParams } from "../../components/minigames/bugSquash/score";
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

/** Bug Squash (Job Task pool): tap crawling bugs, avoid friendly features. */
export const BUG_SQUASH: MinigameDefinition = {
  id: "bugSquash",
  titleKey: "minigames:bugSquash.title",
  rulesKey: "minigames:bugSquash.rules",
  pools: ["jobTask"],
  durationFor: (difficulty) => getBugSquashParams(difficulty).durationMs,
  difficultyParams: (difficulty) => {
    const p = getBugSquashParams(difficulty);
    return {
      lines: p.lines,
      spawnIntervalMs: p.spawnIntervalMs,
      crawlSpeed: p.crawlSpeed,
      featureRatio: p.featureRatio,
      maxConcurrent: p.maxConcurrent,
    };
  },
  variants: [
    {
      id: "bugSquash:prodOutage",
      titleKey: "minigames:bugSquash.variants.prodOutage",
      payoffMultiplier: 1.25,
      params: {
        speedMultiplier: 1.28,
        spawnIntervalMultiplier: 0.78,
        variantStyle: "prodOutage",
      },
    },
    {
      id: "bugSquash:nightShift",
      titleKey: "minigames:bugSquash.variants.nightShift",
      params: {
        variantStyle: "nightShift",
      },
    },
  ],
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
  BUG_SQUASH,
  WORD_RAIN,
];
