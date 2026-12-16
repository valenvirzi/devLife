import { describe, expect, it } from "vitest";
import {
  createInitialPersistedState,
  createInitialRunState,
} from "../initialRun";
import {
  PERSISTENCE_VERSION,
  extractPersistedState,
  migratePersistedState,
} from "../persistence";
import {
  buildCoreStatsSummary,
  buildPerkTotalsSummary,
  buildRunStatsSummary,
  buildSkillGroups,
  getStartingSkillsSnapshot,
} from "../profileSummary";

describe("profileSummary", () => {
  it("captures startingSkills in stats when creating an initial run", () => {
    const run = createInitialRunState({
      backgroundId: "cs_grad",
      startImmediately: true,
    });
    const snapshot = getStartingSkillsSnapshot(run);

    expect(run.stats.startingSkills).toBeDefined();
    expect(snapshot.programmingSkills).toBe(run.player.programmingSkills);
    expect(snapshot.languages.javaScript).toBe(run.player.skills.languages.javaScript);
    expect(snapshot.specializations.frontEnd).toBe(
      run.player.skills.specializations.frontEnd,
    );
  });

  it("falls back to background defaults when startingSkills is missing (older v2 saves)", () => {
    const run = createInitialRunState({
      backgroundId: "bootcamp_grad",
      startImmediately: true,
    });
    const withoutSnapshot = {
      ...run,
      stats: {
        decompressCount: 0,
        consumablesUsed: 0,
        companiesWorked: [],
      },
    };

    const snapshot = getStartingSkillsSnapshot(withoutSnapshot);
    expect(snapshot.programmingSkills).toBe(run.player.programmingSkills);
    expect(snapshot.frameworks.react).toBe(run.player.skills.frameworks.react);
  });

  it("computes +N this run deltas for core stats and grouped skill bars", () => {
    const run = createInitialRunState({ startImmediately: true });
    const starting = getStartingSkillsSnapshot(run);

    const progressedPlayer = {
      ...run.player,
      programmingSkills: run.player.programmingSkills + 14,
      softSkills: run.player.softSkills - 2,
      skills: {
        specializations: {
          ...run.player.skills.specializations,
          frontEnd: run.player.skills.specializations.frontEnd + 22,
        },
        languages: {
          ...run.player.skills.languages,
          typeScript: run.player.skills.languages.typeScript + 35,
        },
        frameworks: {
          ...run.player.skills.frameworks,
          react: run.player.skills.frameworks.react + 18,
        },
      },
    };

    const core = buildCoreStatsSummary(progressedPlayer, starting);
    expect(core).toEqual([
      { id: "programmingSkills", value: 24, delta: 14 },
      { id: "softSkills", value: 8, delta: -2 },
      { id: "learningSkills", value: 10, delta: 0 },
    ]);

    const groups = buildSkillGroups(progressedPlayer, starting);
    expect(groups.map((g) => g.groupId)).toEqual([
      "specializations",
      "languages",
      "frameworks",
    ]);

    const frontEnd = groups[0].entries.find((e) => e.id === "frontEnd");
    const typeScript = groups[1].entries.find((e) => e.id === "typeScript");
    const react = groups[2].entries.find((e) => e.id === "react");

    expect(frontEnd).toEqual({ id: "frontEnd", level: 32, delta: 22 });
    expect(typeScript).toEqual({ id: "typeScript", level: 45, delta: 35 });
    expect(react).toEqual({ id: "react", level: 28, delta: 18 });
  });

  it("derives perk totals from both statModifiers and getAggregatedPerkEffects", () => {
    const totals = buildPerkTotalsSummary({
      acquiredPerks: [
        "deep_reserves",
        "deep_reserves",
        "polymath_mind",
        "lucky_break",
        "workaholic",
      ],
    });

    const byKey = Object.fromEntries(totals.map((entry) => [entry.key, entry.value]));
    expect(byKey.energyMax).toBe(30);
    expect(byKey.energyRecovery).toBe(6);
    expect(byKey.learningSkills).toBe(4);
    expect(byKey.xpGainBonusPercent).toBe(15);
    expect(byKey.critChance).toBe(20);
    expect(byKey.jobStressReduction).toBe(-4);
    expect(byKey.focusMax).toBeUndefined();
  });

  it("returns empty perk totals when no perks are acquired", () => {
    expect(buildPerkTotalsSummary({ acquiredPerks: [] })).toEqual([]);
  });

  it("summarizes run stats including tasks, courses, promotions, and minigame grades", () => {
    const run = createInitialRunState({ startImmediately: true });
    const summary = buildRunStatsSummary({
      totalTasksCompleted: 12,
      promotionsEarned: 2,
      player: {
        ...run.player,
        completedCoursesIds: ["c1", "c2", "c3"],
      },
      minigameStats: {
        rounds: 7,
        bestStreak: 4,
        grades: { S: 2, A: 3, B: 1, C: 1, F: 0 },
      },
    });

    expect(summary).toEqual({
      tasksCompleted: 12,
      coursesCompleted: 3,
      promotionsEarned: 2,
      minigameRounds: 7,
      minigameBestStreak: 4,
      minigameGrades: { S: 2, A: 3, B: 1, C: 1, F: 0 },
    });
  });

  it("preserves stats.startingSkills across persistence v2 round-trip", () => {
    expect(PERSISTENCE_VERSION).toBe(2);
    const initial = createInitialPersistedState({
      backgroundId: "cs_grad",
      startImmediately: true,
    });
    const extracted = extractPersistedState(initial);
    const migrated = migratePersistedState(extracted, PERSISTENCE_VERSION);

    expect(migrated.stats.startingSkills).toEqual(initial.stats.startingSkills);
  });
});
