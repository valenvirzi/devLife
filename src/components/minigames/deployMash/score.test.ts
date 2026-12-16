import { describe, expect, it } from "vitest";
import {
  gradeFromPerformance,
  gradePerformance,
} from "../../../gameEngine/minigames/focusedSession";
import {
  DEPLOY_MASH_LONG_DURATION_MS,
  DEPLOY_MASH_MAX_TAPS_PER_SECOND,
  DEPLOY_MASH_MIN_TAP_INTERVAL_MS,
  DEPLOY_MASH_SHORT_DURATION_MS,
  clampDeployMashDifficulty,
  createDeployMashState,
  deployMashDurationFor,
  deployMashPerformance,
  getDeployMashParams,
  getDeployReleaseMeta,
  registerDeployTap,
  tickDeployMash,
} from "./score";

function simulateConstantTapRate(
  difficulty: number,
  tapsPerSecond: number,
  durationMsOverride?: number,
) {
  const params = getDeployMashParams(difficulty);
  const durationMs = durationMsOverride ?? params.durationMs;
  const intervalMs = 1_000 / tapsPerSecond;
  let state = createDeployMashState();
  let nextTapAt = 0;
  const stepMs = 10;

  for (let t = 0; t <= durationMs; t += stepMs) {
    if (t > 0) {
      state = tickDeployMash(state, stepMs, params);
    }
    while (nextTapAt <= t && nextTapAt <= durationMs) {
      state = registerDeployTap(state, nextTapAt, params).state;
      nextTapAt += intervalMs;
    }
  }

  return {
    params,
    state,
    performance: deployMashPerformance(state.peakProgress, params.target),
  };
}

describe("deployMash/score", () => {
  it("uses 8 s for difficulties 1-2 and 10 s for difficulty 3", () => {
    expect(deployMashDurationFor(1)).toBe(DEPLOY_MASH_SHORT_DURATION_MS);
    expect(deployMashDurationFor(2)).toBe(DEPLOY_MASH_SHORT_DURATION_MS);
    expect(deployMashDurationFor(3)).toBe(DEPLOY_MASH_LONG_DURATION_MS);
    expect(clampDeployMashDifficulty(0)).toBe(1);
    expect(clampDeployMashDifficulty(99)).toBe(3);
    expect(clampDeployMashDifficulty(Number.NaN)).toBe(1);
  });

  it("normalizes peak progress against target and clamps to [0, 1]", () => {
    expect(deployMashPerformance(0, 50)).toBe(0);
    expect(deployMashPerformance(25, 50)).toBe(0.5);
    expect(deployMashPerformance(50, 50)).toBe(1);
    expect(deployMashPerformance(80, 50)).toBe(1);
    expect(deployMashPerformance(-5, 50)).toBe(0);
    expect(deployMashPerformance(10, 0)).toBe(0);
    expect(deployMashPerformance(Number.NaN, 50)).toBe(0);
  });

  it("drains progress slowly without reducing peakProgress", () => {
    const params = getDeployMashParams(1);
    let state = createDeployMashState();
    state = registerDeployTap(state, 0, params).state;
    state = registerDeployTap(state, 100, params).state;
    state = registerDeployTap(state, 200, params).state;
    expect(state.progress).toBe(3);
    expect(state.peakProgress).toBe(3);

    state = tickDeployMash(state, 1_000, params);
    expect(state.progress).toBeCloseTo(3 - params.drainPerSecond, 5);
    expect(state.peakProgress).toBe(3);

    // Draining past 0 clamps at 0.
    state = tickDeployMash(state, 10_000, params);
    expect(state.progress).toBe(0);
    expect(state.peakProgress).toBe(3);
  });

  it("caps inputs faster than ~25 taps/s", () => {
    const params = getDeployMashParams(1);
    expect(DEPLOY_MASH_MAX_TAPS_PER_SECOND).toBe(25);
    expect(DEPLOY_MASH_MIN_TAP_INTERVAL_MS).toBe(40);

    let state = createDeployMashState();
    // Fire 100 taps in 1 second (every 10 ms = 100 taps/s).
    for (let i = 0; i < 100; i += 1) {
      state = registerDeployTap(state, i * 10, params).state;
    }

    // At most 25 taps should be accepted in 1000 ms (at 0, 40, 80, ..., 960).
    expect(state.acceptedTaps).toBe(25);
    expect(state.cappedTaps).toBe(75);
    expect(state.progress).toBe(25);
  });

  it("marks shipped when bar reaches target and stops draining", () => {
    const params = getDeployMashParams(1);
    let state = createDeployMashState();
    let justShippedCount = 0;

    for (let i = 0; i < params.target + 5; i += 1) {
      const outcome = registerDeployTap(
        state,
        i * DEPLOY_MASH_MIN_TAP_INTERVAL_MS,
        params,
      );
      state = outcome.state;
      if (outcome.justShipped) justShippedCount += 1;
    }

    expect(state.shipped).toBe(true);
    expect(justShippedCount).toBe(1);
    expect(state.progress).toBe(params.target);
    expect(state.peakProgress).toBe(params.target);

    // Further ticks do not drain a shipped build.
    const afterTick = tickDeployMash(state, 5_000, params);
    expect(afterTick.progress).toBe(params.target);
  });

  it("tunes ~7 taps/s to grade A across all difficulties", () => {
    for (const difficulty of [1, 2, 3]) {
      const { performance } = simulateConstantTapRate(difficulty, 7);
      expect(gradeFromPerformance(performance)).toBe("A");
    }
  });

  it("tunes Tap assist fixed rate to land in B and caps grade at B", () => {
    for (const difficulty of [1, 2, 3]) {
      const params = getDeployMashParams(difficulty);
      const assistRate = 1_000 / params.tapAssistIntervalMs;
      const { performance } = simulateConstantTapRate(difficulty, assistRate);
      expect(gradeFromPerformance(performance)).toBe("B");
      expect(
        gradePerformance(performance, { extendedTime: false, tapAssist: true }),
      ).toBe("B");
    }

    // Even at 100% performance (e.g. with Extended time + Tap assist), grade is capped at B.
    expect(
      gradePerformance(1, { extendedTime: true, tapAssist: true }),
    ).toBe("B");
    expect(
      gradePerformance(1, { extendedTime: false, tapAssist: true }),
    ).toBe("B");
  });

  it("produces deterministic release metadata for a given seed", () => {
    const a = getDeployReleaseMeta(42);
    const b = getDeployReleaseMeta(42);
    const c = getDeployReleaseMeta(99);
    expect(a).toEqual(b);
    expect(a.versionTag).toMatch(/^v\d+\.\d+\.\d+$/);
    expect(a.commitHash).toMatch(/^[0-9a-f]{6}$/);
    expect(a).not.toEqual(c);
  });
});
