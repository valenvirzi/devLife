import { GENERAL_SYMBOLS, getVocabulary } from "../../../data/codeVocabulary";

export const COMMIT_MATCH_DURATION_MS = 20_000;
export const COMMIT_MATCH_DEFAULT_DECK_SIZE = 160;
export const COMMIT_MATCH_TARGET_MATCH_RATIO = 0.45;
export const COMMIT_MATCH_MAX_COMBO_MULTIPLIER = 4;
export const COMMIT_MATCH_COMBO_STEP = 3;

export type CommitMatchChoice = "same" | "different";
export type CommitCardCategory = "operator" | "bracket" | "tag" | "token";

export interface CommitMatchParams {
  difficulty: number;
  targetScore: number;
  lookalikeChance: number;
  matchRatio: number;
}

export interface CommitCard {
  id: number;
  symbol: string;
  /** True when this card's symbol matches the immediately preceding card (false for index 0). */
  isMatch: boolean;
  /** True when this card was intentionally chosen as a near-miss lookalike of the previous card. */
  isLookalike: boolean;
  /** Short 6-character deterministic git-like commit hash for card art. */
  commitHash: string;
  category: CommitCardCategory;
}

export interface CommitMatchState {
  /** Current card index in the deck. Index 0 is the initial reference card. */
  index: number;
  score: number;
  /** Consecutive correct answers; resets to 0 on a wrong answer. */
  comboStreak: number;
  bestCombo: number;
  correctCount: number;
  wrongCount: number;
  totalAnswered: number;
}

export interface CommitAnswerOutcome {
  state: CommitMatchState;
  correct: boolean;
  pointsEarned: number;
  multiplier: number;
}

const TARGET_SCORES: readonly number[] = [36, 42, 48, 54, 60];
const LOOKALIKE_CHANCES: readonly number[] = [0.2, 0.35, 0.5, 0.62, 0.72];

/**
 * Groups of visually similar dev symbols used to create near-miss lookalikes
 * when the next card is Different.
 */
const LOOKALIKE_GROUPS: readonly (readonly string[])[] = [
  ["=>", "->", ">=", "<=", "==", "!=", "===", "!==", "="],
  ["{}", "[]", "()", "<>", "</>", "</", "/>", "{...}", "{{ }}", "{% %}", "{{}}"],
  ["&&", "||", "++", "--", "**", "//", "/*", "::", "?: ", "?:", "?.", "??"],
  ["#id", ".cls", ".a", "#a", "@", "#", "$", "$()", "${}", "#{}"],
  ["px", "rem", "%", "sm:", "md:", "lg:", "hover:", "dark:"],
  ["[ ]", "[x]", "✓", "✗", "./", "../", "/", "200", "404", "500"],
  ["[id]", "[...]", "<T>", "as", "!", ":"],
];

export function clampCommitMatchDifficulty(difficulty: number): number {
  if (!Number.isFinite(difficulty)) return 1;
  return Math.max(1, Math.min(5, Math.round(difficulty)));
}

export function getCommitMatchParams(difficulty: number): CommitMatchParams {
  const clamped = clampCommitMatchDifficulty(difficulty);
  return {
    difficulty: clamped,
    targetScore: TARGET_SCORES[clamped - 1],
    lookalikeChance: LOOKALIKE_CHANCES[clamped - 1],
    matchRatio: COMMIT_MATCH_TARGET_MATCH_RATIO,
  };
}

/**
 * Returns the symbol pool for a Commit Match round:
 * - Final Project rounds (`techKey` provided) use that course tech's symbols from `codeVocabulary.ts`.
 * - Job Task rounds (`techKey` omitted) use `GENERAL_SYMBOLS`.
 */
export function getCommitMatchSymbolPool(techKey?: string): readonly string[] {
  const raw = techKey ? getVocabulary(techKey).symbols : GENERAL_SYMBOLS;
  const unique = Array.from(new Set(raw));
  return unique.length >= 2 ? unique : GENERAL_SYMBOLS;
}

/** Finds near-miss lookalike symbols for `symbol` that exist inside `pool`. */
export function getLookalikesInPool(
  symbol: string,
  pool: readonly string[],
): string[] {
  const poolSet = new Set(pool);
  const matches = new Set<string>();
  for (const group of LOOKALIKE_GROUPS) {
    if (!group.includes(symbol)) continue;
    for (const candidate of group) {
      if (candidate !== symbol && poolSet.has(candidate)) {
        matches.add(candidate);
      }
    }
  }
  return Array.from(matches);
}

export function classifySymbol(symbol: string): CommitCardCategory {
  if (/^[<{[(].*[>}\])]$/.test(symbol) || symbol === "</" || symbol === "/>") {
    return symbol.includes("<") || symbol.includes(">") ? "tag" : "bracket";
  }
  if (/^[=<>!&|+\-*/:?.;#@$%]+$/.test(symbol)) {
    return "operator";
  }
  return "token";
}

function generateCommitHash(rng: () => number): string {
  const hex = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += hex[Math.floor(rng() * 16) % 16];
  }
  return out;
}

function pickFrom<T>(items: readonly T[], rng: () => number): T {
  const idx = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[idx];
}

export interface GenerateDeckOptions {
  count?: number;
  difficulty: number;
  techKey?: string;
  rng: () => number;
}

/**
 * Pure, deterministic card-sequence generator for Commit Match.
 * Targets ~45% match ratio (40-50%) and scales near-miss lookalike frequency by difficulty.
 */
export function generateCommitMatchDeck(
  options: GenerateDeckOptions,
): CommitCard[] {
  const count = Math.max(2, options.count ?? COMMIT_MATCH_DEFAULT_DECK_SIZE);
  const params = getCommitMatchParams(options.difficulty);
  const pool = getCommitMatchSymbolPool(options.techKey);
  const deck: CommitCard[] = [];

  const firstSymbol = pickFrom(pool, options.rng);
  deck.push({
    id: 0,
    symbol: firstSymbol,
    isMatch: false,
    isLookalike: false,
    commitHash: generateCommitHash(options.rng),
    category: classifySymbol(firstSymbol),
  });

  for (let i = 1; i < count; i += 1) {
    const prev = deck[i - 1];
    const shouldMatch = options.rng() < params.matchRatio;

    if (shouldMatch) {
      deck.push({
        id: i,
        symbol: prev.symbol,
        isMatch: true,
        isLookalike: false,
        commitHash: generateCommitHash(options.rng),
        category: prev.category,
      });
      continue;
    }

    const lookalikes = getLookalikesInPool(prev.symbol, pool);
    const useLookalike =
      lookalikes.length > 0 && options.rng() < params.lookalikeChance;
    const candidates = useLookalike
      ? lookalikes
      : pool.filter((s) => s !== prev.symbol);
    const nextSymbol = pickFrom(candidates, options.rng);

    deck.push({
      id: i,
      symbol: nextSymbol,
      isMatch: false,
      isLookalike: useLookalike,
      commitHash: generateCommitHash(options.rng),
      category: classifySymbol(nextSymbol),
    });
  }

  return deck;
}

/** Combo multiplier grows every 3 consecutive correct answers, capped at 4x. */
export function getComboMultiplier(comboStreak: number): number {
  const safeStreak = Math.max(0, Math.floor(comboStreak));
  return Math.min(
    COMMIT_MATCH_MAX_COMBO_MULTIPLIER,
    1 + Math.floor(safeStreak / COMMIT_MATCH_COMBO_STEP),
  );
}

export function createCommitMatchState(): CommitMatchState {
  return {
    index: 0,
    score: 0,
    comboStreak: 0,
    bestCombo: 0,
    correctCount: 0,
    wrongCount: 0,
    totalAnswered: 0,
  };
}

/** Advance from the initial reference card (index 0) to the first answerable card (index 1). */
export function advanceFromReferenceCard(
  state: CommitMatchState,
): CommitMatchState {
  if (state.index !== 0) return state;
  return { ...state, index: 1 };
}

/** Apply a player's "same" or "different" answer to the current card. */
export function answerCommitCard(
  state: CommitMatchState,
  deck: readonly CommitCard[],
  choice: CommitMatchChoice,
): CommitAnswerOutcome {
  if (state.index <= 0 || state.index >= deck.length) {
    return {
      state,
      correct: false,
      pointsEarned: 0,
      multiplier: getComboMultiplier(state.comboStreak),
    };
  }

  const card = deck[state.index];
  const expectedMatch = choice === "same";
  const correct = card.isMatch === expectedMatch;
  const nextIndex = Math.min(deck.length - 1, state.index + 1);

  if (correct) {
    const multiplier = getComboMultiplier(state.comboStreak);
    const nextCombo = state.comboStreak + 1;
    return {
      state: {
        index: nextIndex,
        score: state.score + multiplier,
        comboStreak: nextCombo,
        bestCombo: Math.max(state.bestCombo, nextCombo),
        correctCount: state.correctCount + 1,
        wrongCount: state.wrongCount,
        totalAnswered: state.totalAnswered + 1,
      },
      correct: true,
      pointsEarned: multiplier,
      multiplier,
    };
  }

  return {
    state: {
      index: nextIndex,
      score: state.score,
      comboStreak: 0,
      bestCombo: state.bestCombo,
      correctCount: state.correctCount,
      wrongCount: state.wrongCount + 1,
      totalAnswered: state.totalAnswered + 1,
    },
    correct: false,
    pointsEarned: 0,
    multiplier: 1,
  };
}

/** Normalized performance in [0, 1] per GDD 03: clamp(score / targetScore, 0, 1). */
export function commitMatchPerformance(
  score: number,
  targetScore: number,
): number {
  if (!Number.isFinite(score) || !Number.isFinite(targetScore) || targetScore <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, score / targetScore));
}
