import {
  getGuessAnswers,
  getValidGuesses,
} from "../../../data/codeVocabulary";

export const KEYWORD_GUESS_DURATION_MS = 60_000;
export const KEYWORD_GUESS_MAX_TRIES = 5;
export const KEYWORD_GUESS_PAYOFF_MULTIPLIER = 1.5;
export const KEYWORD_GUESS_PRESSURE_THRESHOLD_MS = 10_000;
export const KEYWORD_GUESS_LAST_SECONDS_PENALTY_THRESHOLD_MS = 5_000;
export const KEYWORD_GUESS_LAST_SECONDS_PENALTY = 0.05;

export type LetterMark = "correct" | "present" | "absent";

export interface EvaluatedGuess {
  word: string;
  marks: LetterMark[];
}

export type KeyboardStatus = Record<string, LetterMark>;

const MARK_PRIORITY: Readonly<Record<LetterMark, number>> = {
  absent: 1,
  present: 2,
  correct: 3,
};

/**
 * Deterministically picks a 4-6 letter course-tech answer from `codeVocabulary.ts`.
 */
export function pickKeywordAnswer(
  techKey: string | undefined,
  rng: () => number,
): string {
  const answers = getGuessAnswers(techKey);
  if (answers.length === 0) return "CLASS";
  const index = Math.min(answers.length - 1, Math.floor(rng() * answers.length));
  return answers[index];
}

/**
 * Returns the set of valid uppercase guesses for `techKey` that match `answerLength`.
 */
export function getValidGuessSet(
  techKey: string | undefined,
  answerLength: number,
): ReadonlySet<string> {
  const valid = getValidGuesses(techKey).filter(
    (word) => word.length === answerLength,
  );
  return new Set(valid);
}

/**
 * Checks whether `guess` is a valid dictionary word for `techKey` of length `answerLength`.
 */
export function isValidKeywordGuess(
  guess: string,
  techKey: string | undefined,
  answerLength: number,
): boolean {
  const normalized = guess.trim().toUpperCase();
  if (normalized.length !== answerLength) return false;
  return getValidGuessSet(techKey, answerLength).has(normalized);
}

/**
 * Pure two-pass letter-marking function.
 *
 * Pass 1 marks exact matches ("correct") and consumes those letters from the answer pool.
 * Pass 2 marks remaining letters as "present" only while unmatched copies remain in the answer;
 * otherwise marks them "absent".
 *
 * Example: answer "CLASS", guess "SPASS" -> ["absent", "absent", "correct", "correct", "correct"].
 */
export function markGuessLetters(answer: string, guess: string): LetterMark[] {
  const target = answer.toUpperCase();
  const attempt = guess.toUpperCase();
  const len = target.length;
  const marks: LetterMark[] = new Array<LetterMark>(len).fill("absent");
  const remaining: Record<string, number> = {};

  for (let i = 0; i < len; i += 1) {
    const ch = target[i];
    if (attempt[i] === ch) {
      marks[i] = "correct";
    } else {
      remaining[ch] = (remaining[ch] ?? 0) + 1;
    }
  }

  for (let i = 0; i < len; i += 1) {
    if (marks[i] === "correct") continue;
    const ch = attempt[i];
    if (ch && (remaining[ch] ?? 0) > 0) {
      marks[i] = "present";
      remaining[ch] -= 1;
    }
  }

  return marks;
}

/**
 * Merges all evaluated guesses into a per-letter keyboard status map,
 * keeping the highest-priority mark seen for each letter (`correct` > `present` > `absent`).
 */
export function mergeKeyboardStatus(
  guesses: readonly EvaluatedGuess[],
): KeyboardStatus {
  const status: KeyboardStatus = {};
  for (const { word, marks } of guesses) {
    for (let i = 0; i < word.length; i += 1) {
      const ch = word[i].toUpperCase();
      const mark = marks[i];
      if (!mark) continue;
      const existing = status[ch];
      if (!existing || MARK_PRIORITY[mark] > MARK_PRIORITY[existing]) {
        status[ch] = mark;
      }
    }
  }
  return status;
}

export interface KeywordGuessPerformanceInput {
  solved: boolean;
  guessesUsed: number;
  remainingMs: number;
}

/**
 * Normalized performance in [0, 1] per GDD 03 (#keyword-guess):
 * - solved in 1-2 guesses = 1.0
 * - solved in 3 guesses = 0.85
 * - solved in 4 guesses = 0.70
 * - solved in 5 guesses = 0.55
 * - unsolved = 0.20 (still teaches the word)
 * - solving with < 5 s left applies a -0.05 time-pressure penalty.
 */
export function keywordGuessPerformance(
  input: KeywordGuessPerformanceInput,
): number {
  if (!input.solved) return 0.2;

  const tries = Math.max(1, Math.min(KEYWORD_GUESS_MAX_TRIES, Math.round(input.guessesUsed)));
  let base: number;
  if (tries <= 2) {
    base = 1.0;
  } else if (tries === 3) {
    base = 0.85;
  } else if (tries === 4) {
    base = 0.7;
  } else {
    base = 0.55;
  }

  const penalty =
    input.remainingMs < KEYWORD_GUESS_LAST_SECONDS_PENALTY_THRESHOLD_MS
      ? KEYWORD_GUESS_LAST_SECONDS_PENALTY
      : 0;

  return Math.max(0, Math.min(1, Number((base - penalty).toFixed(4))));
}
