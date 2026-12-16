import type { MinigameDefinition } from "./pool";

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

export const MINIGAME_DEFINITIONS: readonly MinigameDefinition[] = [DEBUG_TAP];
