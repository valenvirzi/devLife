export interface BugSquashDifficultyParams {
  /** Round length in ms (12 / 15 / 18 s). */
  durationMs: number;
  /** Number of code lines on the editor board (6–8). */
  lines: number;
  /** Base interval between spawns in ms. */
  spawnIntervalMs: number;
  /** Base crawl speed in board-widths per second (0..1). */
  crawlSpeed: number;
  /** Probability [0, 1] that a spawned entity is a friendly feature decoy. */
  featureRatio: number;
  /** Maximum concurrent crawling entities on the board. */
  maxConcurrent: number;
}

/**
 * Difficulty scaling table for Bug Squash (GDD 03 · Bug Squash).
 * Indexed by task difficulty 1–3.
 */
export const BUG_SQUASH_DIFFICULTY_PARAMS: Readonly<
  Record<1 | 2 | 3, BugSquashDifficultyParams>
> = {
  1: {
    durationMs: 12000,
    lines: 6,
    spawnIntervalMs: 950,
    crawlSpeed: 0.24,
    featureRatio: 0.2,
    maxConcurrent: 4,
  },
  2: {
    durationMs: 15000,
    lines: 7,
    spawnIntervalMs: 780,
    crawlSpeed: 0.3,
    featureRatio: 0.25,
    maxConcurrent: 5,
  },
  3: {
    durationMs: 18000,
    lines: 8,
    spawnIntervalMs: 620,
    crawlSpeed: 0.37,
    featureRatio: 0.3,
    maxConcurrent: 6,
  },
};

export function clampBugSquashDifficulty(difficulty: number): 1 | 2 | 3 {
  if (!Number.isFinite(difficulty) || difficulty <= 1) return 1;
  if (difficulty >= 3) return 3;
  return Math.round(difficulty) as 1 | 2 | 3;
}

export function getBugSquashParams(
  difficulty: number,
): BugSquashDifficultyParams {
  return BUG_SQUASH_DIFFICULTY_PARAMS[clampBugSquashDifficulty(difficulty)];
}

export interface BugSquashScoreInput {
  /** Bugs squashed by the player. */
  squashed: number;
  /** Friendly features mistakenly tapped. */
  wrongTaps: number;
  /** Total bugs spawned during the round (excludes friendly features). */
  spawned: number;
}

/**
 * Pure performance normalisation for Bug Squash (GDD 03):
 * `performance = clamp((squashed − 0.5 × wrongTaps) / spawned, 0, 1)`
 */
export function bugSquashPerformance(input: BugSquashScoreInput): number {
  const { squashed, wrongTaps, spawned } = input;
  if (
    !Number.isFinite(squashed) ||
    !Number.isFinite(wrongTaps) ||
    !Number.isFinite(spawned) ||
    spawned <= 0
  ) {
    return 0;
  }
  const raw = (Math.max(0, squashed) - 0.5 * Math.max(0, wrongTaps)) / spawned;
  return Math.min(1, Math.max(0, raw));
}
