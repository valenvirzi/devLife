import { getAllKeywords, getVocabulary } from "../../../data/codeVocabulary";
import { clampPerformance } from "../../../gameEngine/minigames/focusedSession";
import type { MinigameParams } from "../../../gameEngine/minigames/pool";

/**
 * Pure engine and scoring for Word Rain (GDD 03).
 * Supports both Type mode (physical keyboard) and Word Catch (touch tap mode).
 */

export type WordRainMode = "type" | "tap";

export interface WordRainTierParams {
  tier: number;
  typeMaxConcurrent: number;
  typeSpawnIntervalMs: number;
  typeFallDurationMs: number;
  typeMaxWordLength: number;
  tapMaxConcurrent: number;
  tapSpawnIntervalMs: number;
  tapFallDurationMs: number;
  tapDecoyRatio: number;
  wrongTapLockMs: number;
}

export interface FallingWord {
  id: number;
  text: string;
  isDecoy: boolean;
  /** Horizontal lane index (0..3) to prevent overlap on 375px viewports. */
  lane: number;
  /** Vertical progress from 0 (top) to 1 (floor). */
  y: number;
  /** Progress per millisecond (staggered per word). */
  speedPerMs: number;
  spawnedAtMs: number;
}

export interface TypeScoreInput {
  cleared: number;
  spawned: number;
  correctKeystrokes: number;
  totalKeystrokes: number;
}

export interface TapScoreInput {
  validCleared: number;
  validSpawned: number;
  wrongTaps: number;
  decoySpawned: number;
}

export interface PrefixMatchResult {
  matchingIds: number[];
  /** Lowest (most urgent) matching word. */
  targetId: number | null;
  /** Lowest matching word that is completely typed. */
  completedId: number | null;
}

export interface KeystrokeResult {
  nextBuffer: string;
  /** True when the keystroke matched at least one active word. */
  correct: boolean;
  /** False for control keys like Backspace or Escape. */
  countedKeystroke: boolean;
  completedWordId: number | null;
  matchingIds: number[];
  targetId: number | null;
}

export const WRONG_TAP_LOCK_MS = 400;
export const WORD_RAIN_LANES = 4;

/** GDD 03: 15 s (tier 1-2), 20 s (tier 3-5). */
export function wordRainDurationFor(difficulty: number): number {
  const tier = clampTier(difficulty);
  return tier <= 2 ? 15_000 : 20_000;
}

export function clampTier(difficulty: number): number {
  if (!Number.isFinite(difficulty)) return 1;
  return Math.max(1, Math.min(5, Math.floor(difficulty)));
}

/**
 * Tier parameters matching GDD 03:
 * - Type mode: 2-5 concurrent words, scaling length & fall speed.
 * - Word Catch (tap mode): 4-7 concurrent words, 40-60% decoys, faster falls,
 *   400 ms input lock on wrong tap, tuned for parity with Type mode.
 */
const TIER_TABLE: readonly WordRainTierParams[] = [
  {
    tier: 1,
    typeMaxConcurrent: 2,
    typeSpawnIntervalMs: 1450,
    typeFallDurationMs: 5600,
    typeMaxWordLength: 6,
    tapMaxConcurrent: 4,
    tapSpawnIntervalMs: 850,
    tapFallDurationMs: 4100,
    tapDecoyRatio: 0.45,
    wrongTapLockMs: WRONG_TAP_LOCK_MS,
  },
  {
    tier: 2,
    typeMaxConcurrent: 3,
    typeSpawnIntervalMs: 1300,
    typeFallDurationMs: 5100,
    typeMaxWordLength: 8,
    tapMaxConcurrent: 5,
    tapSpawnIntervalMs: 760,
    tapFallDurationMs: 3700,
    tapDecoyRatio: 0.48,
    wrongTapLockMs: WRONG_TAP_LOCK_MS,
  },
  {
    tier: 3,
    typeMaxConcurrent: 4,
    typeSpawnIntervalMs: 1200,
    typeFallDurationMs: 4600,
    typeMaxWordLength: 10,
    tapMaxConcurrent: 6,
    tapSpawnIntervalMs: 680,
    tapFallDurationMs: 3300,
    tapDecoyRatio: 0.52,
    wrongTapLockMs: WRONG_TAP_LOCK_MS,
  },
  {
    tier: 4,
    typeMaxConcurrent: 4,
    typeSpawnIntervalMs: 1080,
    typeFallDurationMs: 4200,
    typeMaxWordLength: 14,
    tapMaxConcurrent: 6,
    tapSpawnIntervalMs: 610,
    tapFallDurationMs: 3000,
    tapDecoyRatio: 0.56,
    wrongTapLockMs: WRONG_TAP_LOCK_MS,
  },
  {
    tier: 5,
    typeMaxConcurrent: 5,
    typeSpawnIntervalMs: 950,
    typeFallDurationMs: 3700,
    typeMaxWordLength: 20,
    tapMaxConcurrent: 7,
    tapSpawnIntervalMs: 540,
    tapFallDurationMs: 2700,
    tapDecoyRatio: 0.6,
    wrongTapLockMs: WRONG_TAP_LOCK_MS,
  },
];

export function getWordRainTierParams(difficulty: number): WordRainTierParams {
  return TIER_TABLE[clampTier(difficulty) - 1];
}

export interface ResolvedWordRainParams extends WordRainTierParams {
  /** True for Polyglot Pack: draws keywords from every tech. */
  polyglot: boolean;
}

const MIN_SPAWN_INTERVAL_MS = 250;
const MIN_FALL_DURATION_MS = 1200;

/**
 * Resolves effective Word Rain params by applying variant modifiers
 * (e.g. Downpour's faster/denser rain, Polyglot Pack's all-tech pool)
 * on top of the base tier table.
 */
export function resolveWordRainParams(
  params: MinigameParams,
): ResolvedWordRainParams {
  const tier = typeof params.tier === "number" ? params.tier : 1;
  const base = getWordRainTierParams(tier);

  const speedMultiplier =
    typeof params.speedMultiplier === "number" && params.speedMultiplier > 0
      ? params.speedMultiplier
      : 1;
  const spawnIntervalMultiplier =
    typeof params.spawnIntervalMultiplier === "number" &&
    params.spawnIntervalMultiplier > 0
      ? params.spawnIntervalMultiplier
      : 1;
  const maxConcurrentBonus =
    typeof params.maxConcurrentBonus === "number" &&
    Number.isFinite(params.maxConcurrentBonus)
      ? Math.max(0, Math.round(params.maxConcurrentBonus))
      : 0;
  const polyglot = params.polyglot === true;

  return {
    ...base,
    typeMaxConcurrent: base.typeMaxConcurrent + maxConcurrentBonus,
    tapMaxConcurrent: base.tapMaxConcurrent + maxConcurrentBonus,
    typeSpawnIntervalMs: Math.max(
      MIN_SPAWN_INTERVAL_MS,
      Math.round(base.typeSpawnIntervalMs * spawnIntervalMultiplier),
    ),
    tapSpawnIntervalMs: Math.max(
      MIN_SPAWN_INTERVAL_MS,
      Math.round(base.tapSpawnIntervalMs * spawnIntervalMultiplier),
    ),
    typeFallDurationMs: Math.max(
      MIN_FALL_DURATION_MS,
      Math.round(base.typeFallDurationMs / speedMultiplier),
    ),
    tapFallDurationMs: Math.max(
      MIN_FALL_DURATION_MS,
      Math.round(base.tapFallDurationMs / speedMultiplier),
    ),
    polyglot,
  };
}

/**
 * Type mode score (GDD 03):
 * `performance = 0.75 * (cleared / spawned) + 0.25 * accuracy`
 */
export function wordRainTypePerformance(input: TypeScoreInput): number {
  const clearRatio =
    input.spawned > 0 ? clampPerformance(input.cleared / input.spawned) : 0;
  const accuracy =
    input.totalKeystrokes > 0
      ? clampPerformance(input.correctKeystrokes / input.totalKeystrokes)
      : 0;
  return clampPerformance(0.75 * clearRatio + 0.25 * accuracy);
}

/**
 * Word Catch tap mode score (GDD 03):
 * `performance = clamp((validCleared - 1.0 * wrongTaps) / validSpawned, 0, 1) * 0.9 + 0.1 * (1 - decoyTapRate)`
 */
export function wordRainTapPerformance(input: TapScoreInput): number {
  const netClear =
    input.validSpawned > 0
      ? clampPerformance(
          (input.validCleared - 1.0 * input.wrongTaps) / input.validSpawned,
        )
      : 0;
  const decoyTapRate =
    input.decoySpawned > 0
      ? clampPerformance(input.wrongTaps / input.decoySpawned)
      : 0;
  return clampPerformance(netClear * 0.9 + 0.1 * (1 - decoyTapRate));
}

/**
 * Pure prefix-matching helper.
 * Matches all non-decoy active words whose text starts with `buffer`
 * (case-insensitive for smooth physical-keyboard play), targeting the lowest
 * (largest `y`, most urgent) matching word.
 */
export function matchPrefixCandidates(
  words: readonly FallingWord[],
  buffer: string,
): PrefixMatchResult {
  if (buffer.length === 0) {
    return { matchingIds: [], targetId: null, completedId: null };
  }
  const needle = buffer.toLowerCase();
  const matches = words
    .filter((w) => !w.isDecoy && w.text.toLowerCase().startsWith(needle))
    .sort((a, b) => (b.y !== a.y ? b.y - a.y : a.id - b.id));

  if (matches.length === 0) {
    return { matchingIds: [], targetId: null, completedId: null };
  }

  const completed = matches.find((w) => w.text.length === buffer.length);
  return {
    matchingIds: matches.map((w) => w.id),
    targetId: matches[0].id,
    completedId: completed ? completed.id : null,
  };
}

/**
 * Applies a single keyboard key to the current Type mode buffer.
 * Wrong keystrokes are counted against accuracy without wiping the buffer.
 */
export function applyTypeKeystroke(
  words: readonly FallingWord[],
  currentBuffer: string,
  key: string,
): KeystrokeResult {
  if (key === "Backspace") {
    const nextBuffer = currentBuffer.slice(0, -1);
    const match = matchPrefixCandidates(words, nextBuffer);
    return {
      nextBuffer,
      correct: true,
      countedKeystroke: false,
      completedWordId: null,
      matchingIds: match.matchingIds,
      targetId: match.targetId,
    };
  }

  if (key === "Escape") {
    return {
      nextBuffer: "",
      correct: true,
      countedKeystroke: false,
      completedWordId: null,
      matchingIds: [],
      targetId: null,
    };
  }

  if (key.length !== 1) {
    const match = matchPrefixCandidates(words, currentBuffer);
    return {
      nextBuffer: currentBuffer,
      correct: false,
      countedKeystroke: false,
      completedWordId: null,
      matchingIds: match.matchingIds,
      targetId: match.targetId,
    };
  }

  const candidateBuffer = currentBuffer + key;
  const match = matchPrefixCandidates(words, candidateBuffer);
  if (match.matchingIds.length === 0) {
    const prevMatch = matchPrefixCandidates(words, currentBuffer);
    return {
      nextBuffer: currentBuffer,
      correct: false,
      countedKeystroke: true,
      completedWordId: null,
      matchingIds: prevMatch.matchingIds,
      targetId: prevMatch.targetId,
    };
  }

  if (match.completedId !== null) {
    return {
      nextBuffer: "",
      correct: true,
      countedKeystroke: true,
      completedWordId: match.completedId,
      matchingIds: [],
      targetId: null,
    };
  }

  return {
    nextBuffer: candidateBuffer,
    correct: true,
    countedKeystroke: true,
    completedWordId: null,
    matchingIds: match.matchingIds,
    targetId: match.targetId,
  };
}

/** Picks a valid keyword for the round's tech (or all techs in Polyglot Pack), respecting tier length preference. */
export function pickWordForTier(
  tech: string | undefined,
  tier: number,
  rng: () => number,
  activeTexts: ReadonlySet<string>,
  polyglot = false,
): string {
  const keywords = polyglot ? getAllKeywords() : getVocabulary(tech).keywords;
  const { typeMaxWordLength } = getWordRainTierParams(tier);

  const lengthFiltered = keywords.filter((w) => w.length <= typeMaxWordLength);
  const basePool = lengthFiltered.length >= 4 ? lengthFiltered : keywords;
  const freshPool = basePool.filter((w) => !activeTexts.has(w));
  const pool = freshPool.length > 0 ? freshPool : basePool;

  const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[index];
}

/** Picks a lane that minimizes crowding near the top of the playfield. */
export function pickSpawnLane(
  words: readonly FallingWord[],
  rng: () => number,
): number {
  const topOccupied = new Set(
    words.filter((w) => w.y < 0.25).map((w) => w.lane),
  );
  const openLanes: number[] = [];
  for (let lane = 0; lane < WORD_RAIN_LANES; lane++) {
    if (!topOccupied.has(lane)) openLanes.push(lane);
  }
  const pool =
    openLanes.length > 0
      ? openLanes
      : Array.from({ length: WORD_RAIN_LANES }, (_, i) => i);
  const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[index];
}

/** Staggers fall speed by ±15% so words overtake each other and create priority choices. */
export function staggeredSpeedPerMs(
  baseFallDurationMs: number,
  rng: () => number,
): number {
  const factor = 0.85 + rng() * 0.3;
  return 1 / (baseFallDurationMs * factor);
}
