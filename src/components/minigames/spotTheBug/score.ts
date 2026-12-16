/**
 * Pure scoring and difficulty parameters for Spot the Bug (GDD 03).
 * No React or DOM imports here so tests run in Node.
 */

export interface SpotTheBugDifficultyParams {
  durationMs: number;
  targetBugs: number;
  baseCrowdSize: number;
  baseDriftSpeed: number;
  wrongTapPenaltyMs: number;
}

export const SPOT_THE_BUG_DURATION_MS = 15_000;
export const SPOT_THE_BUG_WRONG_TAP_PENALTY_MS = 1_000;

const DIFFICULTY_TABLE: Record<1 | 2 | 3 | 4 | 5, SpotTheBugDifficultyParams> = {
  1: {
    durationMs: SPOT_THE_BUG_DURATION_MS,
    targetBugs: 5,
    baseCrowdSize: 9,
    baseDriftSpeed: 0.07,
    wrongTapPenaltyMs: SPOT_THE_BUG_WRONG_TAP_PENALTY_MS,
  },
  2: {
    durationMs: SPOT_THE_BUG_DURATION_MS,
    targetBugs: 6,
    baseCrowdSize: 12,
    baseDriftSpeed: 0.09,
    wrongTapPenaltyMs: SPOT_THE_BUG_WRONG_TAP_PENALTY_MS,
  },
  3: {
    durationMs: SPOT_THE_BUG_DURATION_MS,
    targetBugs: 7,
    baseCrowdSize: 15,
    baseDriftSpeed: 0.11,
    wrongTapPenaltyMs: SPOT_THE_BUG_WRONG_TAP_PENALTY_MS,
  },
  4: {
    durationMs: SPOT_THE_BUG_DURATION_MS,
    targetBugs: 7,
    baseCrowdSize: 18,
    baseDriftSpeed: 0.13,
    wrongTapPenaltyMs: SPOT_THE_BUG_WRONG_TAP_PENALTY_MS,
  },
  5: {
    durationMs: SPOT_THE_BUG_DURATION_MS,
    targetBugs: 8,
    baseCrowdSize: 20,
    baseDriftSpeed: 0.15,
    wrongTapPenaltyMs: SPOT_THE_BUG_WRONG_TAP_PENALTY_MS,
  },
};

export function clampDifficulty(difficulty: number): 1 | 2 | 3 | 4 | 5 {
  const rounded = Math.round(Number.isFinite(difficulty) ? difficulty : 1);
  if (rounded <= 1) return 1;
  if (rounded === 2) return 2;
  if (rounded === 3) return 3;
  if (rounded === 4) return 4;
  return 5;
}

export function getSpotTheBugParams(
  difficulty: number,
): SpotTheBugDifficultyParams {
  return DIFFICULTY_TABLE[clampDifficulty(difficulty)];
}

export interface SpotTheBugScoreInput {
  bugsFound: number;
  targetBugs: number;
}

/**
 * GDD 03: performance = clamp(bugsFound / targetForDifficulty, 0, 1).
 */
export function spotTheBugPerformance(input: SpotTheBugScoreInput): number {
  const target = Math.max(0, input.targetBugs);
  if (target <= 0) return 0;
  const found = Math.max(0, input.bugsFound);
  const raw = found / target;
  return Math.max(0, Math.min(1, raw));
}
