import { describe, expect, it } from "vitest";
import {
  BASE_WEEKLY_LIVING_EXPENSES,
  createInitialMetaState,
  createInitialRunState,
  resetCareerRunState,
  type PersistedGameState,
} from "./initialRun";
import type { CareerScorecard } from "./interfaces/CareerScorecard";

describe("createInitialRunState", () => {
  it("creates balanced rookie stats and empty career state for a new Career Run", () => {
    const run = createInitialRunState();

    expect(run.isFirstTime).toBe(true);
    expect(run.currentWeek).toBe(0);
    expect(run.currentJobSearchTries).toBe(0);
    expect(run.currentJob).toBeNull();
    expect(run.currentJobTask).toBeNull();
    expect(run.availableJobs).toEqual([]);
    expect(run.currentCourse).toBeNull();
    expect(run.currentCourseFinalProject).toBeNull();
    expect(run.weeklyExpenses).toBe(40);
    expect(BASE_WEEKLY_LIVING_EXPENSES).toBe(40);

    expect(run.player.name).toBe("Player");
    expect(run.player.age).toBe(936);
    expect(run.player.money).toBe(250);
    expect(run.player.level).toBe(1);
    expect(run.player.currentXp).toBe(0);
    expect(run.player.pendingUpgrades).toBe(0);
    expect(run.player.experience).toBe(0);
    expect(run.player.currentJobTenure).toBeUndefined();

    expect(run.player.currentEnergy).toBe(100);
    expect(run.player.energyMax).toBe(100);
    expect(run.player.currentFocus).toBe(100);
    expect(run.player.focusMax).toBe(100);
    expect(run.player.energyRecovery).toBe(15);
    expect(run.player.focusRecovery).toBe(15);

    expect(run.player.learningSkills).toBe(10);
    expect(run.player.programmingSkills).toBe(10);
    expect(run.player.softSkills).toBe(10);

    for (const category of ["languages", "frameworks", "specializations"] as const) {
      const skillEntries = Object.entries(run.player.skills[category]);
      expect(skillEntries.length).toBeGreaterThan(0);
      for (const [, value] of skillEntries) {
        expect(value).toBe(10);
      }
    }

    expect(run.player.boughtCoursesIds).toEqual([]);
    expect(run.player.completedCoursesIds).toEqual([]);
    expect(run.player.ownedPassiveItemsIds).toEqual([]);
    expect(run.player.ownedConsumableItems).toEqual({});
    expect(run.player.acquaintancesIds).toEqual([]);
    expect(run.player.friendsIds).toEqual([]);
  });

  it("trims custom player names and creates independent run instances", () => {
    const first = createInitialRunState({ playerName: "  Ada  " });
    const second = createInitialRunState({ playerName: "   " });

    expect(first.player.name).toBe("Ada");
    expect(second.player.name).toBe("Player");

    first.player.ownedPassiveItemsIds.push("coffee-machine");
    first.player.skills.languages.html = 99;
    expect(second.player.ownedPassiveItemsIds).toEqual([]);
    expect(second.player.skills.languages.html).toBe(10);
  });
});

describe("resetCareerRunState", () => {
  it("resets active Career Run fields while preserving cross-run meta state", () => {
    const pastScorecard: CareerScorecard = {
      id: "run-1",
      playerName: "Grace",
      completedAt: "2026-01-01T00:00:00.000Z",
      outcome: "goal_achieved",
      careerGoalId: "climb_to_lead",
      grade: "A",
      weeksPlayed: 210,
      peakSeniority: "Lead",
      netWorth: 42000,
      highestLevel: 14,
      tasksCompleted: 32,
      coursesCompleted: 9,
    };

    const activeState: PersistedGameState = {
      ...createInitialRunState({ playerName: "Grace" }),
      ...createInitialMetaState(),
      isFirstTime: false,
      currentWeek: 84,
      currentJobSearchTries: 2,
      weeklyExpenses: 190,
      careerHistory: [pastScorecard],
      unlockedThemes: ["dark", "light", "monokai", "neo-brutalism"],
      language: "es",
      theme: "monokai",
      hasReadStorageWarning: true,
    };

    activeState.player.money = 12500;
    activeState.player.level = 9;
    activeState.player.experience = 80;
    activeState.player.ownedPassiveItemsIds = ["minimalist-desk"];
    activeState.player.completedCoursesIds = ["html-1"];

    const reset = resetCareerRunState(activeState);

    // Active run reset to rookie baseline
    expect(reset.isFirstTime).toBe(true);
    expect(reset.currentWeek).toBe(0);
    expect(reset.currentJobSearchTries).toBe(0);
    expect(reset.currentJob).toBeNull();
    expect(reset.currentJobTask).toBeNull();
    expect(reset.availableJobs).toEqual([]);
    expect(reset.currentCourse).toBeNull();
    expect(reset.currentCourseFinalProject).toBeNull();
    expect(reset.weeklyExpenses).toBe(40);
    expect(reset.player.name).toBe("Player");
    expect(reset.player.money).toBe(250);
    expect(reset.player.level).toBe(1);
    expect(reset.player.experience).toBe(0);
    expect(reset.player.ownedPassiveItemsIds).toEqual([]);
    expect(reset.player.completedCoursesIds).toEqual([]);

    // Cross-run meta preserved intact
    expect(reset.careerHistory).toEqual([pastScorecard]);
    expect(reset.careerHistory).not.toBe(activeState.careerHistory);
    expect(reset.unlockedThemes).toEqual([
      "dark",
      "light",
      "monokai",
      "neo-brutalism",
    ]);
    expect(reset.language).toBe("es");
    expect(reset.theme).toBe("monokai");
    expect(reset.hasReadStorageWarning).toBe(true);
  });
});
