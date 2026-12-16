import type { MinigameDefinition } from "./pool";
import { getBugSquashParams } from "../../components/minigames/bugSquash/score";
import {
  clampTier,
  wordRainDurationFor,
} from "../../components/minigames/wordRain/score";
import { getSpotTheBugParams } from "../../components/minigames/spotTheBug/score";
import {
  COMMIT_MATCH_DURATION_MS,
  getCommitMatchParams,
} from "../../components/minigames/commitMatch/score";
import {
  KEYWORD_GUESS_DURATION_MS,
  KEYWORD_GUESS_PAYOFF_MULTIPLIER,
} from "../../components/minigames/keywordGuess/score";
import {
  deployMashDurationFor,
  getDeployMashParams,
} from "../../components/minigames/deployMash/score";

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
  variants: [
    {
      id: "wordRain:downpour",
      titleKey: "minigames:wordRain.variants.downpour",
      payoffMultiplier: 1.25,
      params: {
        speedMultiplier: 1.3,
        spawnIntervalMultiplier: 0.72,
        maxConcurrentBonus: 2,
        variantStyle: "downpour",
      },
    },
    {
      id: "wordRain:polyglotPack",
      titleKey: "minigames:wordRain.variants.polyglotPack",
      params: {
        polyglot: true,
        variantStyle: "polyglotPack",
      },
    },
  ],
};

/** Spot the Bug (Job Task + Final Project pools): find the one lookalike bug in a drifting crowd. */
export const SPOT_THE_BUG: MinigameDefinition = {
  id: "spotTheBug",
  titleKey: "minigames:spotTheBug.title",
  rulesKey: "minigames:spotTheBug.rules",
  pools: ["jobTask", "finalProject"],
  durationFor: (difficulty) => getSpotTheBugParams(difficulty).durationMs,
  difficultyParams: (difficulty) => {
    const p = getSpotTheBugParams(difficulty);
    return {
      targetBugs: p.targetBugs,
      baseCrowdSize: p.baseCrowdSize,
      baseDriftSpeed: p.baseDriftSpeed,
      wrongTapPenaltyMs: p.wrongTapPenaltyMs,
    };
  },
};

/** Commit Match (Job Task + Final Project pools): same-as-previous symbol swipe. */
export const COMMIT_MATCH: MinigameDefinition = {
  id: "commitMatch",
  titleKey: "minigames:commitMatch.title",
  rulesKey: "minigames:commitMatch.rules",
  pools: ["jobTask", "finalProject"],
  durationFor: () => COMMIT_MATCH_DURATION_MS,
  difficultyParams: (difficulty) => {
    const p = getCommitMatchParams(difficulty);
    return {
      difficulty: p.difficulty,
      targetScore: p.targetScore,
      lookalikeChance: p.lookalikeChance,
    };
  },
};

/** Keyword Guess (Final Project pool): guess a 4-6 letter course-tech keyword in 5 tries. */
export const KEYWORD_GUESS: MinigameDefinition = {
  id: "keywordGuess",
  titleKey: "minigames:keywordGuess.title",
  rulesKey: "minigames:keywordGuess.rules",
  pools: ["finalProject"],
  durationFor: () => KEYWORD_GUESS_DURATION_MS,
  difficultyParams: () => ({}),
  payoffMultiplier: KEYWORD_GUESS_PAYOFF_MULTIPLIER,
};

/** Deploy Mash (Job Task pool): mash Deploy to push a draining bar; supports Tap assist. */
export const DEPLOY_MASH: MinigameDefinition = {
  id: "deployMash",
  titleKey: "minigames:deployMash.title",
  rulesKey: "minigames:deployMash.rules",
  pools: ["jobTask"],
  durationFor: deployMashDurationFor,
  difficultyParams: (difficulty) => {
    const p = getDeployMashParams(difficulty);
    return {
      difficulty: p.difficulty,
      target: p.target,
      drainPerSecond: p.drainPerSecond,
    };
  },
  assist: "tapAssist",
};

export const MINIGAME_DEFINITIONS: readonly MinigameDefinition[] = [
  DEBUG_TAP,
  BUG_SQUASH,
  WORD_RAIN,
  SPOT_THE_BUG,
  COMMIT_MATCH,
  KEYWORD_GUESS,
  DEPLOY_MASH,
];
