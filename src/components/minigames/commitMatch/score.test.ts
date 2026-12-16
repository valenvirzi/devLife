import { describe, expect, it } from "vitest";
import { GENERAL_SYMBOLS, getVocabulary } from "../../../data/codeVocabulary";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import {
  advanceFromReferenceCard,
  answerCommitCard,
  clampCommitMatchDifficulty,
  commitMatchPerformance,
  createCommitMatchState,
  generateCommitMatchDeck,
  getComboMultiplier,
  getCommitMatchParams,
  getCommitMatchSymbolPool,
  getLookalikesInPool,
} from "./score";

describe("Commit Match pure engine and scoring", () => {
  it("clamps difficulty to 1..5 and scales targetScore and lookalikeChance monotonically", () => {
    expect(clampCommitMatchDifficulty(0)).toBe(1);
    expect(clampCommitMatchDifficulty(99)).toBe(5);
    expect(clampCommitMatchDifficulty(Number.NaN)).toBe(1);

    const p1 = getCommitMatchParams(1);
    const p3 = getCommitMatchParams(3);
    const p5 = getCommitMatchParams(5);

    expect(p1.targetScore).toBeLessThan(p3.targetScore);
    expect(p3.targetScore).toBeLessThan(p5.targetScore);
    expect(p1.lookalikeChance).toBeLessThan(p3.lookalikeChance);
    expect(p3.lookalikeChance).toBeLessThan(p5.lookalikeChance);
  });

  it("is completely deterministic for a given seed", () => {
    const deckA = generateCommitMatchDeck({
      count: 40,
      difficulty: 3,
      techKey: "react",
      rng: createSeededRng(12345),
    });
    const deckB = generateCommitMatchDeck({
      count: 40,
      difficulty: 3,
      techKey: "react",
      rng: createSeededRng(12345),
    });
    expect(deckA).toEqual(deckB);
  });

  it("maintains a target match ratio between 40% and 50% over large decks", () => {
    const deck = generateCommitMatchDeck({
      count: 1000,
      difficulty: 2,
      rng: createSeededRng(42),
    });
    const answerable = deck.slice(1);
    const matches = answerable.filter((card) => card.isMatch).length;
    const ratio = matches / answerable.length;

    expect(ratio).toBeGreaterThanOrEqual(0.4);
    expect(ratio).toBeLessThanOrEqual(0.5);

    // Every card's isMatch flag must strictly agree with the previous card's symbol
    for (let i = 1; i < deck.length; i += 1) {
      expect(deck[i].isMatch).toBe(deck[i].symbol === deck[i - 1].symbol);
    }
  });

  it("scales near-miss lookalikes upward with difficulty", () => {
    const count = 800;
    const easyDeck = generateCommitMatchDeck({
      count,
      difficulty: 1,
      rng: createSeededRng(99),
    });
    const hardDeck = generateCommitMatchDeck({
      count,
      difficulty: 5,
      rng: createSeededRng(99),
    });

    const easyDifferent = easyDeck.slice(1).filter((c) => !c.isMatch);
    const hardDifferent = hardDeck.slice(1).filter((c) => !c.isMatch);
    const easyLookalikeRate =
      easyDifferent.filter((c) => c.isLookalike).length / easyDifferent.length;
    const hardLookalikeRate =
      hardDifferent.filter((c) => c.isLookalike).length / hardDifferent.length;

    expect(hardLookalikeRate).toBeGreaterThan(easyLookalikeRate + 0.25);
  });

  it("uses GENERAL_SYMBOLS for Job Tasks and course tech symbols for Final Projects", () => {
    const jobPool = getCommitMatchSymbolPool(undefined);
    expect(jobPool).toEqual(GENERAL_SYMBOLS);

    const reactPool = getCommitMatchSymbolPool("react");
    expect(reactPool).toEqual(getVocabulary("react").symbols);

    const reactDeck = generateCommitMatchDeck({
      count: 50,
      difficulty: 2,
      techKey: "react",
      rng: createSeededRng(7),
    });
    for (const card of reactDeck) {
      expect(reactPool).toContain(card.symbol);
    }
  });

  it("finds near-miss lookalikes inside a pool", () => {
    const lookalikes = getLookalikesInPool("=>", GENERAL_SYMBOLS);
    expect(lookalikes).toContain("->");
    expect(lookalikes).not.toContain("=>");
  });

  it("grows combo multiplier on streaks and breaks it on wrong answers", () => {
    expect(getComboMultiplier(0)).toBe(1);
    expect(getComboMultiplier(2)).toBe(1);
    expect(getComboMultiplier(3)).toBe(2);
    expect(getComboMultiplier(6)).toBe(3);
    expect(getComboMultiplier(9)).toBe(4);
    expect(getComboMultiplier(50)).toBe(4);

    const deck = generateCommitMatchDeck({
      count: 20,
      difficulty: 1,
      rng: createSeededRng(101),
    });

    let state = advanceFromReferenceCard(createCommitMatchState());
    expect(state.index).toBe(1);

    // Answer 4 cards correctly: 1 + 1 + 1 + 2 = 5 points
    for (let i = 0; i < 4; i += 1) {
      const card = deck[state.index];
      const outcome = answerCommitCard(
        state,
        deck,
        card.isMatch ? "same" : "different",
      );
      expect(outcome.correct).toBe(true);
      state = outcome.state;
    }
    expect(state.score).toBe(5);
    expect(state.comboStreak).toBe(4);
    expect(state.bestCombo).toBe(4);
    expect(state.correctCount).toBe(4);

    // Answer 1 card wrong: combo resets, score unchanged
    const wrongCard = deck[state.index];
    const wrongOutcome = answerCommitCard(
      state,
      deck,
      wrongCard.isMatch ? "different" : "same",
    );
    expect(wrongOutcome.correct).toBe(false);
    expect(wrongOutcome.pointsEarned).toBe(0);
    expect(wrongOutcome.state.comboStreak).toBe(0);
    expect(wrongOutcome.state.bestCombo).toBe(4);
    expect(wrongOutcome.state.score).toBe(5);
    expect(wrongOutcome.state.wrongCount).toBe(1);
  });

  it("normalizes performance into [0, 1]", () => {
    expect(commitMatchPerformance(0, 36)).toBe(0);
    expect(commitMatchPerformance(18, 36)).toBe(0.5);
    expect(commitMatchPerformance(36, 36)).toBe(1);
    expect(commitMatchPerformance(99, 36)).toBe(1);
    expect(commitMatchPerformance(-5, 36)).toBe(0);
    expect(commitMatchPerformance(10, 0)).toBe(0);
  });
});
