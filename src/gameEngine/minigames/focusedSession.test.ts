import { describe, expect, it } from "vitest";
import { createInitialPersistedState } from "../initialRun";
import type { Job } from "../interfaces/Job";
import type { Task } from "../interfaces/Task";
import {
  FOCUS_COST,
  GRADE_BONUS_MULTIPLIER,
  calculateBonusProgress,
  capGrade,
  getFocusCost,
  getFocusedSessionAvailability,
  getStreakBonus,
  getStreakHeatTier,
  gradeFromPerformance,
  gradePerformance,
  resolveFocusedSession,
  scaleDuration,
  updateStreak,
} from "./focusedSession";

function makeJob(): Job {
  return {
    id: "job",
    title: "Dev",
    company: "Co",
    seniorityLevel: "junior",
    salary: 100,
    requirements: { specializations: {}, languages: {}, frameworks: {} },
  } as unknown as Job;
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    name: "Task",
    duration: 3,
    requiredProgress: 1000,
    currentProgress: 0,
    costPerProgress: 10,
    rewardExp: 100,
    difficulty: 2,
    ...overrides,
  };
}

function makeState() {
  const state = createInitialPersistedState();
  state.currentJob = makeJob();
  state.currentJobTask = makeTask();
  state.player.programmingSkills = 20;
  state.player.currentEnergy = 100;
  state.player.energyMax = 100;
  state.player.currentFocus = 50;
  state.player.focusMax = 100;
  return state;
}

describe("grades", () => {
  it.each([
    [1, "S"],
    [0.9, "S"],
    [0.89, "A"],
    [0.75, "A"],
    [0.74, "B"],
    [0.55, "B"],
    [0.54, "C"],
    [0.35, "C"],
    [0.34, "F"],
    [0, "F"],
  ] as const)("performance %s is grade %s", (performance, grade) => {
    expect(gradeFromPerformance(performance)).toBe(grade);
  });

  it("treats out-of-range and non-finite performance safely", () => {
    expect(gradeFromPerformance(5)).toBe("S");
    expect(gradeFromPerformance(-1)).toBe("F");
    expect(gradeFromPerformance(Number.NaN)).toBe("F");
  });

  it("extended time caps S at A and leaves lower grades alone", () => {
    const assist = { extendedTime: true, tapAssist: false };
    expect(gradePerformance(1, assist)).toBe("A");
    expect(gradePerformance(0.8, assist)).toBe("A");
    expect(gradePerformance(0.6, assist)).toBe("B");
    expect(gradePerformance(0.1, assist)).toBe("F");
  });

  it("tap assist caps at B, the lowest active cap wins", () => {
    expect(gradePerformance(1, { extendedTime: false, tapAssist: true })).toBe("B");
    expect(gradePerformance(1, { extendedTime: true, tapAssist: true })).toBe("B");
    expect(capGrade("C", "A")).toBe("C");
    expect(capGrade("S", null)).toBe("S");
  });

  it("extended time lengthens the round by 50%", () => {
    expect(scaleDuration(10000, { extendedTime: true, tapAssist: false })).toBe(15000);
    expect(scaleDuration(10000, { extendedTime: false, tapAssist: false })).toBe(10000);
  });
});

describe("bonus progress", () => {
  it("pays the GDD multiplier per grade without a streak", () => {
    expect(calculateBonusProgress({ baseProgress: 20, grade: "S", streak: 0 })).toBe(30);
    expect(calculateBonusProgress({ baseProgress: 20, grade: "A", streak: 0 })).toBe(20);
    expect(calculateBonusProgress({ baseProgress: 20, grade: "B", streak: 0 })).toBe(10);
    expect(calculateBonusProgress({ baseProgress: 20, grade: "C", streak: 0 })).toBe(4);
    expect(calculateBonusProgress({ baseProgress: 20, grade: "F", streak: 0 })).toBe(0);
    expect(GRADE_BONUS_MULTIPLIER.F).toBe(0);
  });

  it("adds +10% per streak step, capped at +50%", () => {
    expect(getStreakBonus(0)).toBe(0);
    expect(getStreakBonus(3)).toBeCloseTo(0.3);
    expect(getStreakBonus(5)).toBeCloseTo(0.5);
    expect(getStreakBonus(12)).toBeCloseTo(0.5);
    expect(calculateBonusProgress({ baseProgress: 100, grade: "A", streak: 5 })).toBe(150);
    expect(calculateBonusProgress({ baseProgress: 100, grade: "A", streak: 9 })).toBe(150);
  });

  it("applies the payoff multiplier of a long round", () => {
    expect(
      calculateBonusProgress({ baseProgress: 100, grade: "A", streak: 0, payoffMultiplier: 1.5 }),
    ).toBe(150);
  });
});

describe("focus cost", () => {
  it("costs 5 Focus, and 10 in total on an F", () => {
    expect(getFocusCost("S")).toBe(FOCUS_COST);
    expect(getFocusCost("C")).toBe(5);
    expect(getFocusCost("F")).toBe(10);
  });
});

describe("streak", () => {
  it("grows on B or better and resets on C or F", () => {
    expect(updateStreak(0, 0, "B").streak).toBe(1);
    expect(updateStreak(2, 2, "S").streak).toBe(3);
    const reset = updateStreak(4, 4, "C");
    expect(reset).toMatchObject({ streak: 0, reset: true, bestStreak: 4 });
    expect(updateStreak(0, 0, "F").reset).toBe(false);
    expect(updateStreak(3, 3, "F").streak).toBe(0);
  });

  it("fires the XP burst at 5 and the achievement at 10, once each", () => {
    expect(updateStreak(4, 4, "A").milestones).toEqual(["xpBurst"]);
    expect(updateStreak(5, 5, "A").milestones).toEqual([]);
    expect(updateStreak(9, 9, "A").milestones).toEqual(["achievement"]);
  });

  it("tracks the best streak", () => {
    expect(updateStreak(2, 7, "B").bestStreak).toBe(7);
    expect(updateStreak(7, 7, "B").bestStreak).toBe(8);
  });
});

describe("streak heat", () => {
  it("has tiers at 3, 5 and 10", () => {
    expect([0, 2, 3, 4, 5, 9, 10, 25].map(getStreakHeatTier)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });
});

describe("availability", () => {
  it("is available with enough Energy and Focus", () => {
    const state = makeState();
    expect(getFocusedSessionAvailability(state, "jobTask", true)).toMatchObject({
      available: true,
      focusCost: 5,
      energyCost: 10,
    });
  });

  it("explains why it is unavailable", () => {
    const state = makeState();
    expect(getFocusedSessionAvailability(state, "jobTask", false).reason).toBe("minigamesOff");
    state.player.currentEnergy = 3;
    expect(getFocusedSessionAvailability(state, "jobTask", true).reason).toBe("notEnoughEnergy");
    state.player.currentEnergy = 100;
    state.player.currentFocus = 4;
    expect(getFocusedSessionAvailability(state, "jobTask", true).reason).toBe("notEnoughFocus");
    expect(getFocusedSessionAvailability(state, "finalProject", true).reason).toBe("nothingToWorkOn");
  });
});

describe("resolveFocusedSession", () => {
  const rng = () => 0.99; // never a Lucky Break crit

  it("adds bonus progress through the bonusProgress seam and spends Focus", () => {
    const state = makeState();
    const result = resolveFocusedSession(
      state,
      { context: "jobTask", minigameId: "debugTap", performance: 0.8 },
      rng,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { summary } = result;
    expect(summary.grade).toBe("A");
    expect(summary.bonusProgress).toBe(summary.baseProgress);
    expect(summary.progressAdded).toBe(summary.baseProgress * 2);
    expect(summary.focusSpent).toBe(5);
    expect(result.state.player.currentFocus).toBe(45);
    expect(result.state.player.currentEnergy).toBe(90);
    expect(result.state.focusStreak).toBe(1);
    expect(result.state.minigameStats.rounds).toBe(1);
    expect(result.state.minigameStats.grades.A).toBe(1);
    expect(result.state.minigameBests.debugTap).toBe(80);
    expect(state.focusStreak).toBe(0);
  });

  it("an F gives only the base progress, costs 10 Focus and keeps the streak at 0", () => {
    const state = makeState();
    state.focusStreak = 3;
    const result = resolveFocusedSession(
      state,
      { context: "jobTask", minigameId: "debugTap", performance: 0.1 },
      rng,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.summary.bonusProgress).toBe(0);
    expect(result.summary.progressAdded).toBe(result.summary.baseProgress);
    expect(result.summary.focusSpent).toBe(10);
    expect(result.summary.streakReset).toBe(true);
    expect(result.state.player.currentFocus).toBe(40);
    expect(result.state.focusStreak).toBe(0);
    expect(result.state.minigameStats.bestStreak).toBe(0);
  });

  it("never spends more Focus than the player has on an F", () => {
    const state = makeState();
    state.player.currentFocus = 6;
    const result = resolveFocusedSession(
      state,
      { context: "jobTask", minigameId: "debugTap", performance: 0 },
      rng,
    );
    expect(result.ok && result.state.player.currentFocus).toBe(0);
  });

  it("uses the streak entering the round for the streak bonus", () => {
    const state = makeState();
    state.focusStreak = 5;
    const result = resolveFocusedSession(
      state,
      { context: "jobTask", minigameId: "debugTap", performance: 1 },
      rng,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.summary.streakBonusPercent).toBe(50);
    expect(result.summary.bonusProgress).toBe(
      calculateBonusProgress({
        baseProgress: result.summary.baseProgress,
        grade: "S",
        streak: 5,
      }),
    );
    expect(result.state.focusStreak).toBe(6);
  });

  it("grants the streak XP burst scaled by tier when the streak reaches 5", () => {
    const state = makeState();
    state.focusStreak = 4;
    state.currentJobTask = makeTask({ difficulty: 3 });
    const before = state.player.currentXp;
    const result = resolveFocusedSession(
      state,
      { context: "jobTask", minigameId: "debugTap", performance: 0.6 },
      rng,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.summary.milestones).toEqual(["xpBurst"]);
    expect(result.summary.xpBurst).toBe(150);
    const gained =
      result.state.player.currentXp +
      (result.state.player.level - state.player.level) * 1e9 -
      before;
    expect(gained).toBeGreaterThan(0);
  });

  it("applies extended time's cap and the payoff multiplier", () => {
    const state = makeState();
    const result = resolveFocusedSession(
      state,
      {
        context: "jobTask",
        minigameId: "debugTap",
        performance: 1,
        assist: { extendedTime: true, tapAssist: false },
        payoffMultiplier: 1.5,
      },
      rng,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.summary.grade).toBe("A");
    expect(result.summary.bonusProgress).toBe(Math.round(result.summary.baseProgress * 1.5));
  });

  it("keeps bests per variant and only raises them", () => {
    const state = makeState();
    state.minigameBests = { "debugTap:fast": 90 };
    const result = resolveFocusedSession(
      state,
      { context: "jobTask", minigameId: "debugTap", variantId: "debugTap:fast", performance: 0.5 },
      rng,
    );
    expect(result.ok && result.state.minigameBests["debugTap:fast"]).toBe(90);
    expect(result.ok && result.summary.isNewBest).toBe(false);
  });

  it("tracks best scores separately per minigame, variant, and modeKey", () => {
    let state = makeState();
    const r1 = resolveFocusedSession(
      state,
      {
        context: "jobTask",
        minigameId: "bugSquash",
        variantId: "bugSquash:prodOutage",
        performance: 0.88,
        payoffMultiplier: 1.25,
      },
      rng,
    );
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    state = r1.state;
    expect(state.minigameBests["bugSquash:prodOutage"]).toBe(88);
    expect(state.minigameBests["bugSquash"]).toBeUndefined();

    const r2 = resolveFocusedSession(
      state,
      {
        context: "jobTask",
        minigameId: "wordRain",
        variantId: "wordRain:downpour",
        modeKey: "type",
        performance: 0.92,
        payoffMultiplier: 1.25,
      },
      rng,
    );
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    state = r2.state;
    expect(state.minigameBests["wordRain:downpour:type"]).toBe(92);
    expect(state.minigameBests["wordRain:downpour:tap"]).toBeUndefined();
    expect(state.minigameBests["wordRain:type"]).toBeUndefined();
  });

  it("fails without Energy, Focus or a task", () => {
    const state = makeState();
    state.player.currentFocus = 2;
    expect(
      resolveFocusedSession(state, { context: "jobTask", minigameId: "x", performance: 1 }),
    ).toEqual({ ok: false, error: "notEnoughFocus" });
    expect(
      resolveFocusedSession(makeState(), { context: "finalProject", minigameId: "x", performance: 1 }),
    ).toEqual({ ok: false, error: "nothingToWorkOn" });
  });
});
