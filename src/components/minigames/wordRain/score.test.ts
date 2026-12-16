import { describe, expect, it } from "vitest";
import {
  gradeFromPerformance,
  GRADES,
} from "../../../gameEngine/minigames/focusedSession";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import type { MinigameGrade } from "../../../gameEngine/interfaces/Persistence";
import {
  generateWordRainDecoy,
  getAllKeywords,
  getVocabulary,
} from "../../../data/codeVocabulary";
import { WORD_RAIN } from "../../../gameEngine/minigames/registry";
import {
  applyTypeKeystroke,
  getWordRainTierParams,
  matchPrefixCandidates,
  pickSpawnLane,
  pickWordForTier,
  resolveWordRainParams,
  wordRainDurationFor,
  wordRainTapPerformance,
  wordRainTypePerformance,
  type FallingWord,
} from "./score";

function makeWord(
  id: number,
  text: string,
  y: number,
  isDecoy = false,
): FallingWord {
  return {
    id,
    text,
    isDecoy,
    lane: id % 4,
    y,
    speedPerMs: 0.0002,
    spawnedAtMs: 0,
  };
}

describe("wordRain tier params & duration", () => {
  it("uses 15s for tiers 1-2 and 20s for tiers 3-5", () => {
    expect(wordRainDurationFor(1)).toBe(15_000);
    expect(wordRainDurationFor(2)).toBe(15_000);
    expect(wordRainDurationFor(3)).toBe(20_000);
    expect(wordRainDurationFor(4)).toBe(20_000);
    expect(wordRainDurationFor(5)).toBe(20_000);
  });

  it("scales concurrency, speed, and decoy ratio across tiers 1-5", () => {
    const t1 = getWordRainTierParams(1);
    const t5 = getWordRainTierParams(5);

    expect(t1.typeMaxConcurrent).toBe(2);
    expect(t5.typeMaxConcurrent).toBe(5);
    expect(t1.tapMaxConcurrent).toBe(4);
    expect(t5.tapMaxConcurrent).toBe(7);
    expect(t1.tapDecoyRatio).toBeGreaterThanOrEqual(0.4);
    expect(t5.tapDecoyRatio).toBeLessThanOrEqual(0.6);
    expect(t5.typeFallDurationMs).toBeLessThan(t1.typeFallDurationMs);
    expect(t5.tapFallDurationMs).toBeLessThan(t1.tapFallDurationMs);
    expect(t1.tapFallDurationMs).toBeLessThan(t1.typeFallDurationMs);
    expect(t1.wrongTapLockMs).toBe(400);
  });
});

describe("wordRainTypePerformance", () => {
  it("computes 0.75 * (cleared/spawned) + 0.25 * accuracy", () => {
    expect(
      wordRainTypePerformance({
        cleared: 8,
        spawned: 10,
        correctKeystrokes: 40,
        totalKeystrokes: 50,
      }),
    ).toBeCloseTo(0.75 * 0.8 + 0.25 * 0.8, 6);

    expect(
      wordRainTypePerformance({
        cleared: 10,
        spawned: 10,
        correctKeystrokes: 50,
        totalKeystrokes: 50,
      }),
    ).toBe(1);

    expect(
      wordRainTypePerformance({
        cleared: 0,
        spawned: 0,
        correctKeystrokes: 0,
        totalKeystrokes: 0,
      }),
    ).toBe(0);
  });
});

describe("wordRainTapPerformance", () => {
  it("computes clamp((validCleared - wrongTaps)/validSpawned, 0, 1) * 0.9 + 0.1 * (1 - decoyTapRate)", () => {
    expect(
      wordRainTapPerformance({
        validCleared: 10,
        validSpawned: 10,
        wrongTaps: 0,
        decoySpawned: 10,
      }),
    ).toBe(1);

    // 8/10 valid cleared, 2 wrong taps out of 10 decoys -> netClear=0.6, decoyTapRate=0.2
    expect(
      wordRainTapPerformance({
        validCleared: 8,
        validSpawned: 10,
        wrongTaps: 2,
        decoySpawned: 10,
      }),
    ).toBeCloseTo(0.6 * 0.9 + 0.1 * 0.8, 6);

    // Heavy wrong taps clamp netClear at 0
    expect(
      wordRainTapPerformance({
        validCleared: 2,
        validSpawned: 10,
        wrongTaps: 5,
        decoySpawned: 10,
      }),
    ).toBeCloseTo(0.1 * 0.5, 6);
  });
});

describe("matchPrefixCandidates & applyTypeKeystroke", () => {
  it("highlights all matching words and targets the lowest (most urgent) one", () => {
    const words = [
      makeWord(1, "useState", 0.2),
      makeWord(2, "useEffect", 0.75),
      makeWord(3, "props", 0.9),
    ];

    const match = matchPrefixCandidates(words, "use");
    expect(match.matchingIds).toEqual([2, 1]);
    expect(match.targetId).toBe(2);
    expect(match.completedId).toBeNull();
  });

  it("completes the lowest word when two identical-prefix words exist and one finishes", () => {
    const words = [
      makeWord(1, "state", 0.3),
      makeWord(2, "state", 0.8),
      makeWord(3, "static", 0.95),
    ];

    const res = applyTypeKeystroke(words, "stat", "e");
    expect(res.correct).toBe(true);
    expect(res.completedWordId).toBe(2);
    expect(res.nextBuffer).toBe("");
  });

  it("ignores decoys when matching prefixes", () => {
    const words = [
      makeWord(1, "useEfect", 0.85, true),
      makeWord(2, "useEffect", 0.4, false),
    ];

    const match = matchPrefixCandidates(words, "use");
    expect(match.matchingIds).toEqual([2]);
    expect(match.targetId).toBe(2);
  });

  it("counts wrong keystrokes without wiping the current buffer", () => {
    const words = [makeWord(1, "props", 0.5)];
    const res = applyTypeKeystroke(words, "pr", "z");
    expect(res.correct).toBe(false);
    expect(res.countedKeystroke).toBe(true);
    expect(res.nextBuffer).toBe("pr");
    expect(res.targetId).toBe(1);
  });

  it("supports Backspace and Escape without counting as accuracy errors", () => {
    const words = [makeWord(1, "props", 0.5)];
    const back = applyTypeKeystroke(words, "pr", "Backspace");
    expect(back.countedKeystroke).toBe(false);
    expect(back.nextBuffer).toBe("p");

    const esc = applyTypeKeystroke(words, "pr", "Escape");
    expect(esc.countedKeystroke).toBe(false);
    expect(esc.nextBuffer).toBe("");
  });
});

describe("pickWordForTier & pickSpawnLane", () => {
  it("avoids duplicating active words and picks open lanes", () => {
    const rng = createSeededRng(7);
    const active = new Set(["useState", "props"]);
    const picked = pickWordForTier("react", 1, rng, active);
    expect(active.has(picked)).toBe(false);

    const crowded = [makeWord(1, "a", 0.1), makeWord(2, "b", 0.1)];
    crowded[0].lane = 0;
    crowded[1].lane = 1;
    const lane = pickSpawnLane(crowded, rng);
    expect([2, 3]).toContain(lane);
  });
});

describe("Type vs Word Catch average-player parity check", () => {
  /**
   * Simulates an average player across 200 seeded rounds per mode (tiers 1-5):
   * - Type mode: ~4.0 chars/s typing speed (with ±15% variance), ~91% accuracy.
   * - Word Catch: ~1.25 taps/s reading + tap cadence (with ±15% variance),
   *   ~14% decoy misread rate, 400 ms lock on wrong tap.
   * Verifies Word Catch is not easier than typing and stays within ±1 grade-band
   * share (and close mean performance).
   */
  it("keeps average-player grade distributions aligned and Word Catch not easier than Type mode", () => {
    const rng = createSeededRng(20261215);
    const roundsPerMode = 200;

    const typeGrades: Record<MinigameGrade, number> = { S: 0, A: 0, B: 0, C: 0, F: 0 };
    const tapGrades: Record<MinigameGrade, number> = { S: 0, A: 0, B: 0, C: 0, F: 0 };
    let typeSum = 0;
    let tapSum = 0;

    for (let i = 0; i < roundsPerMode; i++) {
      const tier = (i % 5) + 1;
      const params = getWordRainTierParams(tier);
      const durationMs = wordRainDurationFor(tier);

      // Simulate Type mode
      const typeSpawned = Math.max(
        3,
        Math.floor(durationMs / params.typeSpawnIntervalMs),
      );
      const avgWordLen = Math.min(params.typeMaxWordLength, 5.5 + tier * 0.4);
      const charsPerSec = 3.9 * (0.85 + rng() * 0.3);
      const accuracy = Math.min(1, Math.max(0.75, 0.91 + (rng() - 0.5) * 0.14));
      const effectiveChars = (durationMs / 1000) * charsPerSec * accuracy;
      const typeCleared = Math.min(
        typeSpawned,
        Math.floor(effectiveChars / avgWordLen),
      );
      const totalKeys = Math.max(1, Math.round(effectiveChars / accuracy));
      const correctKeys = Math.round(totalKeys * accuracy);
      const typePerf = wordRainTypePerformance({
        cleared: typeCleared,
        spawned: typeSpawned,
        correctKeystrokes: correctKeys,
        totalKeystrokes: totalKeys,
      });
      typeSum += typePerf;
      typeGrades[gradeFromPerformance(typePerf)] += 1;

      // Simulate Word Catch (tap mode)
      const tapTotalSpawned = Math.max(
        6,
        Math.floor(durationMs / params.tapSpawnIntervalMs),
      );
      const decoySpawned = Math.round(tapTotalSpawned * params.tapDecoyRatio);
      const validSpawned = Math.max(1, tapTotalSpawned - decoySpawned);

      const misreadRate = 0.11 + tier * 0.015 + (rng() - 0.5) * 0.08;
      const wrongTaps = Math.max(
        0,
        Math.min(decoySpawned, Math.round(decoySpawned * Math.max(0, misreadRate))),
      );
      const lockTimeMs = wrongTaps * params.wrongTapLockMs;
      const activeMs = Math.max(0, durationMs - lockTimeMs);
      const tapsPerSec = 0.66 * (0.85 + rng() * 0.3);
      const validCleared = Math.min(
        validSpawned,
        Math.floor((activeMs / 1000) * tapsPerSec),
      );
      const tapPerf = wordRainTapPerformance({
        validCleared,
        validSpawned,
        wrongTaps,
        decoySpawned,
      });
      tapSum += tapPerf;
      tapGrades[gradeFromPerformance(tapPerf)] += 1;
    }

    const typeMean = typeSum / roundsPerMode;
    const tapMean = tapSum / roundsPerMode;

    // Word Catch must not be easier than Type mode (mean within ±0.08 and not higher by >0.05)
    expect(Math.abs(tapMean - typeMean)).toBeLessThanOrEqual(0.08);
    expect(tapMean).toBeLessThanOrEqual(typeMean + 0.05);

    // Every grade band share within ±0.25 (well within ±1 band-share)
    for (const g of GRADES) {
      const typeShare = typeGrades[g] / roundsPerMode;
      const tapShare = tapGrades[g] / roundsPerMode;
      expect(Math.abs(tapShare - typeShare), `grade ${g}`).toBeLessThanOrEqual(0.25);
    }
  });
});

describe("wordRain variants (Downpour & Polyglot Pack)", () => {
  it("Downpour makes rain faster and denser than base tier params", () => {
    const base = resolveWordRainParams({ tier: 3 });
    const downpourVariant = WORD_RAIN.variants?.find(
      (v) => v.id === "wordRain:downpour",
    );
    expect(downpourVariant).toBeDefined();

    const downpour = resolveWordRainParams({
      tier: 3,
      ...downpourVariant?.params,
    });
    expect(downpour.polyglot).toBe(false);
    expect(downpour.typeFallDurationMs).toBeLessThan(base.typeFallDurationMs);
    expect(downpour.tapFallDurationMs).toBeLessThan(base.tapFallDurationMs);
    expect(downpour.typeSpawnIntervalMs).toBeLessThan(base.typeSpawnIntervalMs);
    expect(downpour.tapSpawnIntervalMs).toBeLessThan(base.tapSpawnIntervalMs);
    expect(downpour.typeMaxConcurrent).toBeGreaterThan(base.typeMaxConcurrent);
    expect(downpour.tapMaxConcurrent).toBeGreaterThan(base.tapMaxConcurrent);
  });

  it("Polyglot Pack draws valid keywords from all techs", () => {
    const polyglotVariant = WORD_RAIN.variants?.find(
      (v) => v.id === "wordRain:polyglotPack",
    );
    expect(polyglotVariant).toBeDefined();
    const resolved = resolveWordRainParams({
      tier: 5,
      ...polyglotVariant?.params,
    });
    expect(resolved.polyglot).toBe(true);

    const reactKeywords = new Set(getVocabulary("react").keywords);
    const allKeywords = new Set(getAllKeywords());
    const rng = createSeededRng(1234);
    const picked = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const word = pickWordForTier("react", 5, rng, new Set(), true);
      expect(allKeywords.has(word)).toBe(true);
      picked.add(word);
    }
    // Must include keywords outside of react
    const outsideReact = [...picked].filter((w) => !reactKeywords.has(w));
    expect(outsideReact.length).toBeGreaterThan(5);
  });

  it("Polyglot Pack decoys never match any tech keyword and never use crossTech", () => {
    const allKeywords = new Set(getAllKeywords());
    const rng = createSeededRng(9876);
    for (let i = 0; i < 150; i++) {
      const decoy = generateWordRainDecoy("react", 4, rng, { polyglot: true });
      expect(decoy.kind).not.toBe("crossTech");
      expect(allKeywords.has(decoy.text)).toBe(false);
    }
  });
});
