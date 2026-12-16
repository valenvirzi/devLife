import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import {
  BOARD_EDGE_PADDING,
  createSpotTheBugState,
  generateSpotTheBugRound,
  isSpotTheBugOver,
  MAX_CROWD_SIZE,
  resolveSpotTheBugConfig,
  SCATTER_START_ROUND,
  stepSpotTheBug,
  tapSpotTheBugItem,
} from "./engine";
import { getPairsForRound, LOOKALIKE_PAIRS } from "./pairs";
import {
  getSpotTheBugParams,
  SPOT_THE_BUG_DURATION_MS,
  SPOT_THE_BUG_WRONG_TAP_PENALTY_MS,
  spotTheBugPerformance,
} from "./score";

describe("spotTheBug score", () => {
  it("normalises bugsFound / targetBugs into [0, 1]", () => {
    expect(spotTheBugPerformance({ bugsFound: 0, targetBugs: 5 })).toBe(0);
    expect(spotTheBugPerformance({ bugsFound: 3, targetBugs: 6 })).toBeCloseTo(
      0.5,
    );
    expect(spotTheBugPerformance({ bugsFound: 6, targetBugs: 6 })).toBe(1);
    expect(spotTheBugPerformance({ bugsFound: 10, targetBugs: 6 })).toBe(1);
  });

  it("guards against negative bugsFound and non-positive targetBugs", () => {
    expect(spotTheBugPerformance({ bugsFound: -2, targetBugs: 5 })).toBe(0);
    expect(spotTheBugPerformance({ bugsFound: 4, targetBugs: 0 })).toBe(0);
    expect(spotTheBugPerformance({ bugsFound: 4, targetBugs: -3 })).toBe(0);
  });

  it("returns 15 s duration and 1 s penalty across all difficulty tiers", () => {
    for (let d = 1; d <= 5; d++) {
      const params = getSpotTheBugParams(d);
      expect(params.durationMs).toBe(SPOT_THE_BUG_DURATION_MS);
      expect(params.wrongTapPenaltyMs).toBe(SPOT_THE_BUG_WRONG_TAP_PENALTY_MS);
      expect(params.targetBugs).toBeGreaterThanOrEqual(5);
      expect(params.targetBugs).toBeLessThanOrEqual(8);
    }
    // Clamps out-of-range and NaN inputs safely.
    expect(getSpotTheBugParams(0)).toEqual(getSpotTheBugParams(1));
    expect(getSpotTheBugParams(99)).toEqual(getSpotTheBugParams(5));
    expect(getSpotTheBugParams(Number.NaN)).toEqual(getSpotTheBugParams(1));
  });

  it("scales crowd size and drift speed up with difficulty", () => {
    const easy = getSpotTheBugParams(1);
    const medium = getSpotTheBugParams(3);
    const hard = getSpotTheBugParams(5);
    expect(medium.baseCrowdSize).toBeGreaterThan(easy.baseCrowdSize);
    expect(hard.baseCrowdSize).toBeGreaterThan(medium.baseCrowdSize);
    expect(medium.baseDriftSpeed).toBeGreaterThan(easy.baseDriftSpeed);
    expect(hard.baseDriftSpeed).toBeGreaterThan(medium.baseDriftSpeed);
  });
});

describe("spotTheBug round generator", () => {
  it("guarantees exactly one bug in every generated round across seeds and rounds", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const rng = createSeededRng(seed * 97);
      let lastPairId = null;
      for (let round = 1; round <= 8; round++) {
        const generated = generateSpotTheBugRound({
          round,
          baseCrowdSize: 9,
          baseDriftSpeed: 0.08,
          rng,
          lastPairId,
        });
        const bugCount = generated.items.filter((item) => item.isBug).length;
        expect(bugCount).toBe(1);
        expect(generated.items.length).toBeGreaterThanOrEqual(9);
        expect(generated.items.length).toBeLessThanOrEqual(MAX_CROWD_SIZE);
        for (const item of generated.items) {
          expect(item.x).toBeGreaterThanOrEqual(BOARD_EDGE_PADDING);
          expect(item.x).toBeLessThanOrEqual(1 - BOARD_EDGE_PADDING);
          expect(item.y).toBeGreaterThanOrEqual(BOARD_EDGE_PADDING);
          expect(item.y).toBeLessThanOrEqual(1 - BOARD_EDGE_PADDING);
        }
        lastPairId = generated.pairId;
      }
    }
  });

  it("is deterministic for a given seed", () => {
    const a = generateSpotTheBugRound({
      round: 3,
      baseCrowdSize: 12,
      baseDriftSpeed: 0.09,
      rng: createSeededRng(4242),
      lastPairId: "checkVsCross",
    });
    const b = generateSpotTheBugRound({
      round: 3,
      baseCrowdSize: 12,
      baseDriftSpeed: 0.09,
      rng: createSeededRng(4242),
      lastPairId: "checkVsCross",
    });
    expect(a).toEqual(b);
  });

  it("grows crowd size, drift speed, subtlety tier, and activates scatter at round 4", () => {
    const rng = createSeededRng(1337);
    const r1 = generateSpotTheBugRound({
      round: 1,
      baseCrowdSize: 9,
      baseDriftSpeed: 0.07,
      rng,
    });
    const r3 = generateSpotTheBugRound({
      round: 3,
      baseCrowdSize: 9,
      baseDriftSpeed: 0.07,
      rng,
    });
    const r4 = generateSpotTheBugRound({
      round: 4,
      baseCrowdSize: 9,
      baseDriftSpeed: 0.07,
      rng,
    });
    const r12 = generateSpotTheBugRound({
      round: 12,
      baseCrowdSize: 9,
      baseDriftSpeed: 0.07,
      rng,
    });

    expect(r3.items.length).toBeGreaterThan(r1.items.length);
    expect(r4.items.length).toBeGreaterThan(r3.items.length);
    expect(r12.items.length).toBe(MAX_CROWD_SIZE);

    expect(r3.driftSpeed).toBeGreaterThan(r1.driftSpeed);
    expect(r4.driftSpeed).toBeGreaterThan(r3.driftSpeed);

    expect(r1.scattered).toBe(false);
    expect(r3.scattered).toBe(false);
    expect(r4.scattered).toBe(SCATTER_START_ROUND <= 4);

    // Subtlety tier progression
    expect(getPairsForRound(1).every((p) => p.tier === 1)).toBe(true);
    expect(getPairsForRound(3).every((p) => p.tier <= 2)).toBe(true);
    expect(getPairsForRound(4).every((p) => p.tier >= 2)).toBe(true);
    expect(LOOKALIKE_PAIRS.length).toBeGreaterThanOrEqual(6);
  });

  it("avoids repeating lastPairId when other pairs are eligible", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const round = generateSpotTheBugRound({
        round: 1,
        baseCrowdSize: 9,
        baseDriftSpeed: 0.07,
        rng: createSeededRng(seed),
        lastPairId: "checkVsCross",
      });
      expect(round.pairId).not.toBe("checkVsCross");
    }
  });
});

describe("spotTheBug engine simulation", () => {
  it("advances to a harder round on bug tap and deducts 1 s on wrong tap", () => {
    const rng = createSeededRng(77);
    const base = getSpotTheBugParams(1);
    const config = resolveSpotTheBugConfig(
      {
        targetBugs: base.targetBugs,
        baseCrowdSize: base.baseCrowdSize,
        baseDriftSpeed: base.baseDriftSpeed,
        wrongTapPenaltyMs: base.wrongTapPenaltyMs,
      },
      base.durationMs,
    );
    let state = createSpotTheBugState(config, rng);
    expect(state.currentRound.round).toBe(1);
    expect(state.bugsFound).toBe(0);

    // Tap a wrong item -> +1000 ms elapsed, wrongTaps = 1
    const decoy = state.currentRound.items.find((item) => !item.isBug)!;
    const wrongResult = tapSpotTheBugItem(state, decoy.id, rng);
    expect(wrongResult.events).toEqual(["wrongTap"]);
    expect(wrongResult.state.wrongTaps).toBe(1);
    expect(wrongResult.state.elapsedMs).toBe(SPOT_THE_BUG_WRONG_TAP_PENALTY_MS);
    expect(wrongResult.state.currentRound.round).toBe(1);
    state = wrongResult.state;

    // Tap the bug -> bugsFound = 1, round = 2, exactly one bug in new round
    const bug = state.currentRound.items.find((item) => item.isBug)!;
    const hitResult = tapSpotTheBugItem(state, bug.id, rng);
    expect(hitResult.events).toEqual(["spotBug"]);
    expect(hitResult.state.bugsFound).toBe(1);
    expect(hitResult.state.currentRound.round).toBe(2);
    expect(
      hitResult.state.currentRound.items.filter((item) => item.isBug).length,
    ).toBe(1);
  });

  it("keeps drifting items inside the board bounds and ends when time expires", () => {
    const rng = createSeededRng(505);
    const config = resolveSpotTheBugConfig({}, 5_000);
    let state = createSpotTheBugState(config, rng);

    for (let i = 0; i < 120; i++) {
      state = stepSpotTheBug(state, 50);
      for (const item of state.currentRound.items) {
        expect(item.x).toBeGreaterThanOrEqual(BOARD_EDGE_PADDING);
        expect(item.x).toBeLessThanOrEqual(1 - BOARD_EDGE_PADDING);
        expect(item.y).toBeGreaterThanOrEqual(BOARD_EDGE_PADDING);
        expect(item.y).toBeLessThanOrEqual(1 - BOARD_EDGE_PADDING);
      }
    }

    expect(isSpotTheBugOver(state)).toBe(true);
    expect(state.elapsedMs).toBe(5_000);
  });
});
