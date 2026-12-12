import { describe, expect, it } from "vitest";
import { createInitialPersistedState, resetCareerRunState } from "./initialRun";
import type { CareerScorecard } from "./interfaces/CareerScorecard";
import type { Job } from "./interfaces/Job";
import { ALL_THEME_IDS } from "./interfaces/Theme";
import { migratePersistedState, PERSISTENCE_VERSION } from "./persistence";
import { evaluateThemeUnlocks, isValidThemeId } from "./themeUnlocks";

describe("themeUnlocks", () => {
  it("recognizes all 10 canonical ThemeIds and rejects invalid IDs", () => {
    expect(ALL_THEME_IDS).toHaveLength(10);
    for (const id of ALL_THEME_IDS) {
      expect(isValidThemeId(id)).toBe(true);
    }
    expect(isValidThemeId("nonexistent")).toBe(false);
    expect(isValidThemeId("")).toBe(false);
    expect(isValidThemeId(null)).toBe(false);
    expect(isValidThemeId(123)).toBe(false);
  });

  it("unlocks monokai upon completing 3 courses and not before", () => {
    const base = createInitialPersistedState({ startImmediately: true });
    base.player.completedCoursesIds = ["html-1", "css-1"];

    const before = evaluateThemeUnlocks(base);
    expect(before.newlyUnlocked).toEqual([]);
    expect(before.state.unlockedThemes).not.toContain("monokai");

    const ready = {
      ...base,
      player: {
        ...base.player,
        completedCoursesIds: ["html-1", "css-1", "js-1"],
      },
    };
    const after = evaluateThemeUnlocks(ready);
    expect(after.newlyUnlocked).toEqual(["monokai"]);
    expect(after.state.unlockedThemes).toContain("monokai");
  });

  it("unlocks dracula upon surviving 52 weeks (1 year) and not at week 51", () => {
    const base = createInitialPersistedState({ startImmediately: true });
    base.currentWeek = 51;
    expect(evaluateThemeUnlocks(base).newlyUnlocked).toEqual([]);

    const ready = { ...base, currentWeek: 52 };
    const result = evaluateThemeUnlocks(ready);
    expect(result.newlyUnlocked).toEqual(["dracula"]);
    expect(result.state.unlockedThemes).toContain("dracula");
  });

  it("unlocks crt-terminal upon completing 10 job tasks and not at 9", () => {
    const base = createInitialPersistedState({ startImmediately: true });
    base.totalTasksCompleted = 9;
    expect(evaluateThemeUnlocks(base).newlyUnlocked).toEqual([]);

    const ready = { ...base, totalTasksCompleted: 10 };
    const result = evaluateThemeUnlocks(ready);
    expect(result.newlyUnlocked).toEqual(["crt-terminal"]);
    expect(result.state.unlockedThemes).toContain("crt-terminal");
  });

  it("unlocks synthwave-84 upon reaching $25,000 cash and not at $24,999", () => {
    const base = createInitialPersistedState({ startImmediately: true });
    base.player.money = 24999;
    expect(evaluateThemeUnlocks(base).newlyUnlocked).toEqual([]);

    const ready = {
      ...base,
      player: { ...base.player, money: 25000 },
    };
    const result = evaluateThemeUnlocks(ready);
    expect(result.newlyUnlocked).toEqual(["synthwave-84"]);
    expect(result.state.unlockedThemes).toContain("synthwave-84");
  });

  it("unlocks neo-brutalism upon earning the first promotion", () => {
    const base = createInitialPersistedState({ startImmediately: true });
    base.promotionsEarned = 0;
    expect(evaluateThemeUnlocks(base).newlyUnlocked).toEqual([]);

    const ready = { ...base, promotionsEarned: 1 };
    const result = evaluateThemeUnlocks(ready);
    expect(result.newlyUnlocked).toEqual(["neo-brutalism"]);
    expect(result.state.unlockedThemes).toContain("neo-brutalism");
  });

  it("unlocks neumorphism upon owning 5 passive items at once and not at 4", () => {
    const base = createInitialPersistedState({ startImmediately: true });
    base.player.ownedPassiveItemsIds = ["item-1", "item-2", "item-3", "item-4"];
    expect(evaluateThemeUnlocks(base).newlyUnlocked).toEqual([]);

    const ready = {
      ...base,
      player: {
        ...base.player,
        ownedPassiveItemsIds: [
          "item-1",
          "item-2",
          "item-3",
          "item-4",
          "item-5",
        ],
      },
    };
    const result = evaluateThemeUnlocks(ready);
    expect(result.newlyUnlocked).toEqual(["neumorphism"]);
    expect(result.state.unlockedThemes).toContain("neumorphism");
  });

  it("unlocks claymorphism upon reaching Mid-Level seniority (or higher) via peakSeniority or currentJob", () => {
    const base = createInitialPersistedState({ startImmediately: true });
    base.peakSeniority = "Junior";
    expect(evaluateThemeUnlocks(base).newlyUnlocked).toEqual([]);

    const viaPeak = { ...base, peakSeniority: "Mid-Level" };
    const peakResult = evaluateThemeUnlocks(viaPeak);
    expect(peakResult.newlyUnlocked).toEqual(["claymorphism"]);
    expect(peakResult.state.unlockedThemes).toContain("claymorphism");

    const midJob = {
      id: "job-mid",
      title: "Frontend Developer",
      description: "Build interfaces.",
      seniorityLevel: "Senior",
      company: "Acme",
      salary: 1200,
      salaryModifier: 1,
      isRemote: true,
      otherApplicants: 10,
      requirements: {
        minExperience: 52,
        minProgrammingSkills: 50,
      },
      statImpact: { focus: 12, energy: 20 },
      isBookmarked: false,
    } satisfies Job;

    const viaJob = { ...base, peakSeniority: "Junior", currentJob: midJob };
    const jobResult = evaluateThemeUnlocks(viaJob);
    expect(jobResult.newlyUnlocked).toEqual(["claymorphism"]);
  });

  it("unlocks liquid-glass upon winning any Career Run (goal_achieved or career_horizon), not on defeat", () => {
    const base = createInitialPersistedState({ startImmediately: true });

    const defeatCard: CareerScorecard = {
      id: "run-loss",
      playerName: "Dev",
      completedAt: "2026-01-01T00:00:00.000Z",
      outcome: "burnout",
      grade: "C",
      weeksPlayed: 30,
      peakSeniority: "Junior",
      netWorth: 500,
      highestLevel: 3,
      tasksCompleted: 4,
      coursesCompleted: 1,
    };

    const withDefeat = {
      ...base,
      activeScorecard: defeatCard,
      careerHistory: [defeatCard],
    };
    expect(evaluateThemeUnlocks(withDefeat).newlyUnlocked).toEqual([]);

    const goalWinCard: CareerScorecard = {
      ...defeatCard,
      id: "run-win-goal",
      outcome: "goal_achieved",
      grade: "A",
    };
    const withActiveWin = { ...base, activeScorecard: goalWinCard };
    const activeWinResult = evaluateThemeUnlocks(withActiveWin);
    expect(activeWinResult.newlyUnlocked).toEqual(["liquid-glass"]);

    const horizonWinCard: CareerScorecard = {
      ...defeatCard,
      id: "run-win-horizon",
      outcome: "career_horizon",
      grade: "B",
    };
    const withHistoryWin = { ...base, careerHistory: [horizonWinCard] };
    const historyWinResult = evaluateThemeUnlocks(withHistoryWin);
    expect(historyWinResult.newlyUnlocked).toEqual(["liquid-glass"]);
  });

  it("is idempotent, never duplicates IDs, never re-fires already unlocked themes, and persists all 10 themes across run resets and saves", () => {
    const state = createInitialPersistedState({ startImmediately: true });
    state.currentWeek = 52;
    state.totalTasksCompleted = 10;
    state.promotionsEarned = 1;
    state.peakSeniority = "Lead";
    state.player.money = 30000;
    state.player.completedCoursesIds = ["c1", "c2", "c3"];
    state.player.ownedPassiveItemsIds = ["p1", "p2", "p3", "p4", "p5"];
    state.activeScorecard = {
      id: "run-win",
      playerName: "Ada",
      completedAt: "2026-01-01T00:00:00.000Z",
      outcome: "goal_achieved",
      grade: "S",
      weeksPlayed: 52,
      peakSeniority: "Lead",
      netWorth: 30000,
      highestLevel: 12,
      tasksCompleted: 10,
      coursesCompleted: 3,
    };

    const firstEval = evaluateThemeUnlocks(state);
    expect(firstEval.newlyUnlocked).toHaveLength(8);
    expect(firstEval.state.unlockedThemes).toHaveLength(10);
    expect(new Set(firstEval.state.unlockedThemes)).toEqual(
      new Set(ALL_THEME_IDS),
    );

    // Second evaluation is idempotent and returns same state reference
    const secondEval = evaluateThemeUnlocks(firstEval.state);
    expect(secondEval.newlyUnlocked).toEqual([]);
    expect(secondEval.state).toBe(firstEval.state);
    expect(secondEval.state.unlockedThemes).toHaveLength(10);

    // Persists all 10 themes across Career Run reset
    const withSelectedUnlockable = {
      ...firstEval.state,
      theme: "liquid-glass" as const,
    };
    const reset = resetCareerRunState(withSelectedUnlockable, {
      playerName: "NewRun",
      startImmediately: true,
    });
    expect(reset.unlockedThemes).toHaveLength(10);
    expect(new Set(reset.unlockedThemes)).toEqual(new Set(ALL_THEME_IDS));
    expect(reset.theme).toBe("liquid-glass");

    // Survives versioned persistence migration & drops bogus IDs
    const migrated = migratePersistedState(
      {
        ...reset,
        unlockedThemes: [...reset.unlockedThemes, "invalid-ghost-theme"],
      },
      PERSISTENCE_VERSION,
    );
    expect(migrated.unlockedThemes).toHaveLength(10);
    expect(new Set(migrated.unlockedThemes)).toEqual(new Set(ALL_THEME_IDS));
    expect(migrated.theme).toBe("liquid-glass");
  });
});
