import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import {
  KEYWORD_GUESS_MAX_TRIES,
  getValidGuessSet,
  isValidKeywordGuess,
  keywordGuessPerformance,
  markGuessLetters,
  mergeKeyboardStatus,
  pickKeywordAnswer,
} from "./score";

describe("markGuessLetters", () => {
  it("marks exact matches as correct", () => {
    expect(markGuessLetters("ASYNC", "ASYNC")).toEqual([
      "correct",
      "correct",
      "correct",
      "correct",
      "correct",
    ]);
  });

  it("marks completely disjoint guesses as absent", () => {
    expect(markGuessLetters("QUERY", "FLAGS")).toEqual([
      "absent",
      "absent",
      "absent",
      "absent",
      "absent",
    ]);
  });

  it("handles repeated letters when exact matches consume all copies (CLASS vs SPASS)", () => {
    expect(markGuessLetters("CLASS", "SPASS")).toEqual([
      "absent",
      "absent",
      "correct",
      "correct",
      "correct",
    ]);
  });

  it("handles repeated letters with only one copy in the answer (SCOPE vs SPEED)", () => {
    expect(markGuessLetters("SCOPE", "SPEED")).toEqual([
      "correct",
      "present",
      "present",
      "absent",
      "absent",
    ]);
  });

  it("handles multiple copies in both answer and guess (ARRAY vs AARAA)", () => {
    expect(markGuessLetters("ARRAY", "AARAA")).toEqual([
      "correct",
      "absent",
      "correct",
      "correct",
      "absent",
    ]);
  });

  it("is case-insensitive", () => {
    expect(markGuessLetters("class", "spass")).toEqual([
      "absent",
      "absent",
      "correct",
      "correct",
      "correct",
    ]);
  });
});

describe("pickKeywordAnswer and dictionary checks", () => {
  it("is deterministic for a given seed and tech", () => {
    const first = pickKeywordAnswer("javaScript", createSeededRng(42));
    const second = pickKeywordAnswer("javaScript", createSeededRng(42));
    expect(first).toBe(second);
    expect(first.length).toBeGreaterThanOrEqual(4);
    expect(first.length).toBeLessThanOrEqual(6);
    expect(first).toMatch(/^[A-Z]+$/);
  });

  it("falls back cleanly when techKey is undefined or unknown", () => {
    const answer = pickKeywordAnswer("unknownTech", createSeededRng(7));
    expect(answer).toMatch(/^[A-Z]{4,6}$/);
  });

  it("accepts tech answers and shared dev guesses of matching length, and rejects invalid words", () => {
    expect(isValidKeywordGuess("ASYNC", "javaScript", 5)).toBe(true);
    expect(isValidKeywordGuess("async", "javaScript", 5)).toBe(true);
    expect(isValidKeywordGuess("MERGE", "javaScript", 5)).toBe(true);
    expect(isValidKeywordGuess("ZZZZZ", "javaScript", 5)).toBe(false);
    expect(isValidKeywordGuess("HOOK", "javaScript", 5)).toBe(false);
  });

  it("includes every answer of that length in the valid guess set", () => {
    const answer = pickKeywordAnswer("python", createSeededRng(123));
    const valid = getValidGuessSet("python", answer.length);
    expect(valid.has(answer)).toBe(true);
  });
});

describe("mergeKeyboardStatus", () => {
  it("keeps highest precedence mark: correct > present > absent", () => {
    const status = mergeKeyboardStatus([
      { word: "SPASS", marks: markGuessLetters("CLASS", "SPASS") },
      { word: "SCOPE", marks: markGuessLetters("CLASS", "SCOPE") },
    ]);
    expect(status.S).toBe("correct");
    expect(status.A).toBe("correct");
    expect(status.C).toBe("present");
    expect(status.P).toBe("absent");
  });
});

describe("keywordGuessPerformance", () => {
  it("matches the GDD performance table for solved and unsolved rounds", () => {
    expect(keywordGuessPerformance({ solved: true, guessesUsed: 1, remainingMs: 40_000 })).toBe(1.0);
    expect(keywordGuessPerformance({ solved: true, guessesUsed: 2, remainingMs: 30_000 })).toBe(1.0);
    expect(keywordGuessPerformance({ solved: true, guessesUsed: 3, remainingMs: 20_000 })).toBe(0.85);
    expect(keywordGuessPerformance({ solved: true, guessesUsed: 4, remainingMs: 15_000 })).toBe(0.7);
    expect(
      keywordGuessPerformance({
        solved: true,
        guessesUsed: KEYWORD_GUESS_MAX_TRIES,
        remainingMs: 10_000,
      }),
    ).toBe(0.55);
    expect(
      keywordGuessPerformance({
        solved: false,
        guessesUsed: KEYWORD_GUESS_MAX_TRIES,
        remainingMs: 0,
      }),
    ).toBe(0.2);
  });

  it("applies -0.05 penalty when solved with < 5 s remaining", () => {
    expect(keywordGuessPerformance({ solved: true, guessesUsed: 2, remainingMs: 5_000 })).toBe(1.0);
    expect(keywordGuessPerformance({ solved: true, guessesUsed: 2, remainingMs: 4_999 })).toBe(0.95);
    expect(keywordGuessPerformance({ solved: true, guessesUsed: 5, remainingMs: 1_200 })).toBe(0.5);
  });

  it("does not apply time penalty to unsolved rounds", () => {
    expect(keywordGuessPerformance({ solved: false, guessesUsed: 5, remainingMs: 0 })).toBe(0.2);
  });
});
