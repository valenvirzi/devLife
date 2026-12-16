import { describe, expect, it } from "vitest";
import {
  CODE_VOCABULARY,
  GENERAL_SYMBOLS,
  KEYWORD_GUESS_MAX_LENGTH,
  KEYWORD_GUESS_MIN_LENGTH,
  VOCABULARY_TECHS,
  createCrossTechDecoy,
  createSymbolOrCaseTrap,
  createTypoDecoy,
  generateWordRainDecoy,
  getGuessAnswers,
  getValidGuesses,
  getVocabulary,
  hasVocabulary,
} from "./codeVocabulary";
import { createSeededRng } from "../gameEngine/minigames/pool";
import {
  FRAMEWORKS,
  LANGUAGES,
  SPECIALIZATIONS,
} from "../gameEngine/coursesGeneration";

const ALL_COURSE_TECHS = [...LANGUAGES, ...FRAMEWORKS, ...SPECIALIZATIONS];

describe("codeVocabulary", () => {
  it("covers every course tech", () => {
    for (const tech of ALL_COURSE_TECHS) {
      expect(hasVocabulary(tech), tech).toBe(true);
    }
    expect([...VOCABULARY_TECHS].sort()).toEqual([...ALL_COURSE_TECHS].sort());
  });

  it.each(VOCABULARY_TECHS)("%s has usable lists", (tech) => {
    const vocabulary = CODE_VOCABULARY[tech];
    expect(vocabulary.keywords.length).toBeGreaterThanOrEqual(8);
    expect(vocabulary.symbols.length).toBeGreaterThanOrEqual(8);
    expect(new Set(vocabulary.keywords).size).toBe(vocabulary.keywords.length);
    expect(new Set(vocabulary.answers).size).toBe(vocabulary.answers.length);
  });

  it.each(VOCABULARY_TECHS)(
    "%s answers are 4-6 letter words and a subset of the valid guesses",
    (tech) => {
      const answers = CODE_VOCABULARY[tech].answers;
      const guesses = new Set(getValidGuesses(tech));
      expect(answers.length).toBeGreaterThanOrEqual(8);
      for (const answer of answers) {
        expect(answer, answer).toMatch(/^[A-Z]+$/);
        expect(answer.length).toBeGreaterThanOrEqual(KEYWORD_GUESS_MIN_LENGTH);
        expect(answer.length).toBeLessThanOrEqual(KEYWORD_GUESS_MAX_LENGTH);
        expect(guesses.has(answer), answer).toBe(true);
      }
      expect(getGuessAnswers(tech)).toEqual([...answers]);
    },
  );

  it("valid guesses are 4-6 uppercase letters with no duplicates", () => {
    for (const tech of VOCABULARY_TECHS) {
      const guesses = getValidGuesses(tech);
      expect(new Set(guesses).size).toBe(guesses.length);
      for (const guess of guesses) {
        expect(guess).toMatch(/^[A-Z]{4,6}$/);
      }
    }
  });

  it("falls back to a stable vocabulary for unknown techs", () => {
    expect(getVocabulary("cobol")).toBe(CODE_VOCABULARY.javaScript);
    expect(getVocabulary()).toBe(CODE_VOCABULARY.javaScript);
    expect(GENERAL_SYMBOLS.length).toBeGreaterThan(8);
  });
});

describe("Word Rain decoy generator", () => {
  it.each(VOCABULARY_TECHS)(
    "never produces a valid keyword for %s across tiers and seeds",
    (tech) => {
      const valid = new Set<string>(CODE_VOCABULARY[tech].keywords);
      const rng = createSeededRng(42);
      const kinds = new Set<string>();

      for (let tier = 1; tier <= 5; tier++) {
        for (let i = 0; i < 40; i++) {
          const decoy = generateWordRainDecoy(tech, tier, rng);
          expect(decoy.text.length).toBeGreaterThan(0);
          expect(valid.has(decoy.text), `${tech} tier ${tier}: ${decoy.text}`).toBe(
            false,
          );
          kinds.add(decoy.kind);
        }
      }

      expect(kinds.has("typo")).toBe(true);
      expect(kinds.has("crossTech")).toBe(true);
      expect(kinds.has("symbolTrap")).toBe(true);
    },
  );

  it("individual decoy helpers produce non-valid typos, cross-tech words, and symbol/case traps", () => {
    const rng = createSeededRng(1337);
    const reactValid = new Set<string>(CODE_VOCABULARY.react.keywords);

    const typo = createTypoDecoy("useEffect", 5, rng, reactValid);
    expect(typo).not.toBeNull();
    expect(typo).not.toBe("useEffect");
    expect(reactValid.has(typo!)).toBe(false);

    const cross = createCrossTechDecoy("react", rng);
    expect(reactValid.has(cross)).toBe(false);

    const trap = createSymbolOrCaseTrap("python", rng);
    expect(new Set<string>(CODE_VOCABULARY.python.keywords).has(trap)).toBe(false);
  });
});
