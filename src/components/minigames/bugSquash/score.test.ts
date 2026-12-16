import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import {
  BUG_SQUASH_DIFFICULTY_PARAMS,
  bugSquashPerformance,
  clampBugSquashDifficulty,
  getBugSquashParams,
} from "./score";
import {
  createBugSquashState,
  isBugSquashOver,
  resolveBugSquashConfig,
  stepBugSquash,
  tapBugSquashEntity,
} from "./engine";

describe("bugSquashPerformance", () => {
  it("returns 1 when all spawned bugs are squashed with no wrong taps", () => {
    expect(bugSquashPerformance({ squashed: 10, wrongTaps: 0, spawned: 10 })).toBe(1);
  });

  it("applies the 0.5x penalty per wrong tap", () => {
    expect(bugSquashPerformance({ squashed: 8, wrongTaps: 2, spawned: 10 })).toBeCloseTo(0.7);
  });

  it("clamps below 0 and above 1", () => {
    expect(bugSquashPerformance({ squashed: 1, wrongTaps: 10, spawned: 10 })).toBe(0);
    expect(bugSquashPerformance({ squashed: 15, wrongTaps: 0, spawned: 10 })).toBe(1);
  });

  it("returns 0 when spawned is 0 or non-finite", () => {
    expect(bugSquashPerformance({ squashed: 0, wrongTaps: 0, spawned: 0 })).toBe(0);
    expect(bugSquashPerformance({ squashed: 3, wrongTaps: 0, spawned: Number.NaN })).toBe(0);
  });
});

describe("BUG_SQUASH_DIFFICULTY_PARAMS", () => {
  it("scales duration, lines, speed, spawn rate, and feature ratio across difficulties 1-3", () => {
    const d1 = getBugSquashParams(1);
    const d2 = getBugSquashParams(2);
    const d3 = getBugSquashParams(3);

    expect([d1.durationMs, d2.durationMs, d3.durationMs]).toEqual([12000, 15000, 18000]);
    expect([d1.lines, d2.lines, d3.lines]).toEqual([6, 7, 8]);
    expect(d1.spawnIntervalMs).toBeGreaterThan(d2.spawnIntervalMs);
    expect(d2.spawnIntervalMs).toBeGreaterThan(d3.spawnIntervalMs);
    expect(d1.crawlSpeed).toBeLessThan(d2.crawlSpeed);
    expect(d2.crawlSpeed).toBeLessThan(d3.crawlSpeed);
    expect(d1.featureRatio).toBeLessThan(d2.featureRatio);
    expect(d2.featureRatio).toBeLessThan(d3.featureRatio);
  });

  it("clamps out-of-range difficulties to 1..3", () => {
    expect(clampBugSquashDifficulty(0)).toBe(1);
    expect(clampBugSquashDifficulty(-5)).toBe(1);
    expect(clampBugSquashDifficulty(9)).toBe(3);
    expect(getBugSquashParams(99)).toBe(BUG_SQUASH_DIFFICULTY_PARAMS[3]);
  });
});

describe("Bug Squash engine", () => {
  it("is deterministic for the same seed and inputs", () => {
    const run = () => {
      const rng = createSeededRng(42);
      const config = resolveBugSquashConfig(
        { ...getBugSquashParams(2) },
        15000,
      );
      let state = createBugSquashState(config);
      for (let i = 0; i < 150; i++) {
        state = stepBugSquash(state, 100, rng).state;
        const firstBug = state.entities.find(
          (e) => e.status === "crawling" && e.kind === "bug",
        );
        if (firstBug && i % 7 === 0) {
          state = tapBugSquashEntity(state, firstBug.id).state;
        }
      }
      return {
        squashed: state.squashed,
        spawnedBugs: state.spawnedBugs,
        escapedBugs: state.escapedBugs,
        wrongTaps: state.wrongTaps,
      };
    };

    expect(run()).toEqual(run());
    expect(run().spawnedBugs).toBeGreaterThan(0);
  });

  it("emits squash on bug tap and decoyTap on feature tap", () => {
    const rng = createSeededRng(7);
    const config = resolveBugSquashConfig(
      { ...getBugSquashParams(1), featureRatio: 0.5 },
      12000,
    );
    let state = createBugSquashState(config);

    // Step until we have both a bug and a feature
    for (let i = 0; i < 80; i++) {
      state = stepBugSquash(state, 50, rng).state;
    }

    const bug = state.entities.find((e) => e.status === "crawling" && e.kind === "bug");
    expect(bug).toBeDefined();
    if (bug) {
      const res = tapBugSquashEntity(state, bug.id);
      expect(res.events).toEqual(["squash"]);
      expect(res.state.squashed).toBe(1);
      state = res.state;
    }

    const feature = state.entities.find(
      (e) => e.status === "crawling" && e.kind === "feature",
    );
    if (feature) {
      const res = tapBugSquashEntity(state, feature.id);
      expect(res.events).toEqual(["decoyTap"]);
      expect(res.state.wrongTaps).toBe(1);
      expect(res.state.lastWrongTapMs).toBe(state.elapsedMs);
    }
  });

  it("emits escape and marks the line red when a bug reaches the right edge", () => {
    const rng = createSeededRng(123);
    const config = resolveBugSquashConfig(
      { ...getBugSquashParams(1), crawlSpeed: 0.5 },
      12000,
    );
    let state = createBugSquashState(config);
    let sawEscape = false;

    for (let i = 0; i < 60; i++) {
      const res = stepBugSquash(state, 50, rng);
      state = res.state;
      if (res.events.includes("escape")) {
        sawEscape = true;
        break;
      }
    }

    expect(sawEscape).toBe(true);
    expect(state.escapedBugs).toBeGreaterThan(0);
    expect(state.lineAlertUntilMs.some((until) => until > state.elapsedMs)).toBe(true);
  });

  it("reports round over once elapsedMs reaches durationMs", () => {
    const rng = createSeededRng(1);
    const config = resolveBugSquashConfig({ ...getBugSquashParams(1) }, 2000);
    let state = createBugSquashState(config);
    expect(isBugSquashOver(state)).toBe(false);
    for (let i = 0; i < 20; i++) {
      state = stepBugSquash(state, 100, rng).state;
    }
    expect(isBugSquashOver(state)).toBe(true);
  });
});
