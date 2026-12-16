import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_TARGETS,
  evaluateAchievements,
  getAchievementDefinition,
  getAchievementForTheme,
  isAchievementComplete,
  isValidThemeId,
} from "./achievements";
import {
  createInitialPersistedState,
  resetCareerRunState,
  type PersistedGameState,
} from "./initialRun";
import type { CareerScorecard } from "./interfaces/CareerScorecard";
import type { Job } from "./interfaces/Job";
import { ALL_THEME_IDS } from "./interfaces/Theme";
import { migratePersistedState, PERSISTENCE_VERSION } from "./persistence";

const base = (): PersistedGameState =>
  createInitialPersistedState({ startImmediately: true });

const card = (overrides: Partial<CareerScorecard> = {}): CareerScorecard => ({
  id: "run",
  playerName: "Dev",
  completedAt: "2026-01-01T00:00:00.000Z",
  outcome: "goal_achieved",
  careerGoalId: "climb_to_lead",
  grade: "A",
  weeksPlayed: 50,
  peakSeniority: "Lead",
  netWorth: 1000,
  highestLevel: 5,
  tasksCompleted: 10,
  coursesCompleted: 3,
  ...overrides,
});

const job = (seniorityLevel = "Junior", company = "Acme"): Job => ({
  id: "j",
  title: "Dev",
  description: "",
  seniorityLevel,
  company,
  salary: 100,
  salaryModifier: 1,
  isRemote: false,
  otherApplicants: 1,
  requirements: { minExperience: 0, minProgrammingSkills: 0 },
  statImpact: { focus: 1, energy: 1 },
  isBookmarked: false,
});

const withCounters = (counters: Record<string, number>): PersistedGameState => {
  const s = base();
  return { ...s, achievements: { ...s.achievements, counters } };
};

const withStats = (stats: Record<string, number>): PersistedGameState => {
  const s = base();
  return { ...s, stats: { ...s.stats, ...stats } };
};

/** For each achievement: a state just short of the condition, and one that meets it. */
const CASES: Record<
  string,
  { short: () => PersistedGameState; met: () => PersistedGameState }
> = {
  firstPaycheck: {
    short: base,
    met: () => ({ ...base(), currentJob: job() }),
  },
  converted: { short: base, met: () => withStats({ conversions: 1 }) },
  climber: { short: base, met: () => ({ ...base(), promotionsEarned: 1 }) },
  midLife: {
    short: () => ({ ...base(), peakSeniority: "Junior" }),
    met: () => ({ ...base(), peakSeniority: "Mid-Level" }),
  },
  leadByExample: {
    short: () => ({ ...base(), peakSeniority: "Senior" }),
    met: () => ({ ...base(), peakSeniority: "Lead" }),
  },
  jobHopper: {
    short: () => {
      const s = base();
      return { ...s, stats: { ...s.stats, companiesWorked: ["a", "b", "c"] } };
    },
    met: () => {
      const s = base();
      return { ...s, stats: { ...s.stats, companiesWorked: ["a", "b", "c", "d"] } };
    },
  },
  survivor: { short: base, met: () => withStats({ quickRecoveries: 1 }) },
  rainyDayFund: {
    short: () => ({ ...base(), player: { ...base().player, money: 4999 } }),
    met: () => ({ ...base(), player: { ...base().player, money: 5000 } }),
  },
  synthwaveMoney: {
    short: () => ({ ...base(), player: { ...base().player, money: 24999 } }),
    met: () => ({ ...base(), player: { ...base().player, money: 25000 } }),
  },
  collector: {
    short: () => ({
      ...base(),
      player: { ...base().player, ownedPassiveItemsIds: ["1", "2", "3", "4"] },
    }),
    met: () => ({
      ...base(),
      player: { ...base().player, ownedPassiveItemsIds: ["1", "2", "3", "4", "5"] },
    }),
  },
  penthouse: {
    short: () => ({
      ...base(),
      player: {
        ...base().player,
        ownedPassiveItemsIds: ["lifestyle-housing-2-studio-apartment"],
      },
    }),
    met: () => ({
      ...base(),
      player: {
        ...base().player,
        ownedPassiveItemsIds: ["lifestyle-housing-3-modern-condo"],
      },
    }),
  },
  backFromTheBrink: { short: base, met: () => withStats({ debtRecoveries: 1 }) },
  student: {
    short: () => ({
      ...base(),
      player: { ...base().player, completedCoursesIds: ["a", "b"] },
    }),
    met: () => ({
      ...base(),
      player: { ...base().player, completedCoursesIds: ["a", "b", "c"] },
    }),
  },
  scholar: {
    short: () => ({
      ...base(),
      player: {
        ...base().player,
        completedCoursesIds: Array.from({ length: 11 }, (_, i) => `c${i}`),
      },
    }),
    met: () => ({
      ...base(),
      player: {
        ...base().player,
        completedCoursesIds: Array.from({ length: 12 }, (_, i) => `c${i}`),
      },
    }),
  },
  polyglot: {
    short: () => {
      const p = base().player;
      return {
        ...base(),
        player: {
          ...p,
          skills: { ...p.skills, languages: { ...p.skills.languages, html: 75, css: 80 } },
        },
      };
    },
    met: () => {
      const p = base().player;
      return {
        ...base(),
        player: {
          ...p,
          skills: {
            ...p.skills,
            languages: { ...p.skills.languages, html: 75, css: 80, sql: 99 },
          },
        },
      };
    },
  },
  ticketMachine: {
    short: () => ({ ...base(), totalTasksCompleted: 9 }),
    met: () => ({ ...base(), totalTasksCompleted: 10 }),
  },
  crunchLord: {
    short: () => withStats({ finalWeekTasks: 4 }),
    met: () => withStats({ finalWeekTasks: 5 }),
  },
  oneYearIn: {
    short: () => ({ ...base(), currentWeek: 51 }),
    met: () => ({ ...base(), currentWeek: 52 }),
  },
  closeCall: { short: base, met: () => withStats({ closeCalls: 1 }) },
  zen: {
    short: () => ({
      ...withStats({ burnoutWarnings: 1 }),
      activeScorecard: card(),
    }),
    met: () => ({ ...base(), activeScorecard: card() }),
  },
  exterminator: {
    short: () => withCounters({ bugsSquashed: 199 }),
    met: () => withCounters({ bugsSquashed: 200 }),
  },
  zeroDowntime: {
    short: () => withCounters({ "gradeS:bugSquash:d2": 1 }),
    met: () => withCounters({ "gradeS:bugSquash:d3": 1 }),
  },
  stormChaser: {
    short: () => withCounters({ "gradeS:wordRain:d4": 1 }),
    met: () => withCounters({ "gradeS:wordRain:d5": 1 }),
  },
  fullStackFingers: {
    short: () =>
      withCounters(
        Object.fromEntries(
          ["a", "b", "c", "d", "e"].map((k) => [`wordRainTechRounds_${k}`, 1]),
        ),
      ),
    met: () =>
      withCounters(
        Object.fromEntries(
          ["a", "b", "c", "d", "e", "f"].map((k) => [`wordRainTechRounds_${k}`, 1]),
        ),
      ),
  },
  needleInAHaystack: {
    short: () => withCounters({ bugsSpotted: 6 }),
    met: () => withCounters({ spotBugsBigRound: 1 }),
  },
  photographicMemory: {
    short: () => withCounters({ commitsMatched: 19 }),
    met: () => withCounters({ commitCombo20: 1 }),
  },
  lexicon: {
    short: () => withCounters({ keywordsGuessed: 3 }),
    met: () => withCounters({ keywordIn2: 1 }),
  },
  shipIt: {
    short: () => withCounters({ deploysMashed: 1 }),
    met: () => withCounters({ "gradeS:deployMash": 1 }),
  },
  onFire: {
    short: () => ({ ...base(), focusStreak: 9 }),
    met: () => ({ ...base(), focusStreak: 10 }),
  },
  victory: {
    short: () => ({ ...base(), careerHistory: [card({ outcome: "burnout" })] }),
    met: () => ({ ...base(), careerHistory: [card({ outcome: "career_horizon" })] }),
  },
  hatTrick: {
    short: () => ({
      ...base(),
      careerHistory: [
        card({ careerGoalId: "climb_to_lead" }),
        card({ careerGoalId: "climb_to_lead" }),
        card({ careerGoalId: "financial_freedom" }),
      ],
    }),
    met: () => ({
      ...base(),
      careerHistory: [
        card({ careerGoalId: "climb_to_lead" }),
        card({ careerGoalId: "financial_freedom" }),
      ],
      activeScorecard: card({ careerGoalId: "full_stack_polyglot" }),
    }),
  },
  sTier: {
    short: () => ({ ...base(), careerHistory: [card({ grade: "A" })] }),
    met: () => ({ ...base(), careerHistory: [card({ grade: "S" })] }),
  },
  againstTheOdds: {
    short: () => ({
      ...base(),
      activeModifiers: ["recession"],
      activeScorecard: card(),
    }),
    met: () => ({
      ...base(),
      activeModifiers: ["recession", "crunch-culture"],
      activeScorecard: card(),
    }),
  },
  rubberDuckDebugging: {
    short: () => withStats({ duckTasks: 19 }),
    met: () => withStats({ duckTasks: 20 }),
  },
  touchGrass: {
    short: () => withStats({ decompressCount: 29 }),
    met: () => withStats({ decompressCount: 30 }),
  },
  internForever: {
    short: () => withStats({ internWeeks: 25 }),
    met: () => withStats({ internWeeks: 26 }),
  },
};

describe("achievement definitions", () => {
  it("define the full launch list with unique ids, valid tiers and hidden flags", () => {
    expect(ACHIEVEMENTS).toHaveLength(36);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    expect(ACHIEVEMENTS.filter((a) => a.hidden).map((a) => a.category)).toEqual([
      "hidden",
      "hidden",
      "hidden",
    ]);
    for (const def of ACHIEVEMENTS) {
      expect(["bronze", "silver", "gold"]).toContain(def.tier);
    }
  });

  it("has a condition test for every achievement", () => {
    expect(Object.keys(CASES).sort()).toEqual(ACHIEVEMENTS.map((a) => a.id).sort());
  });

  for (const def of ACHIEVEMENTS) {
    it(`${def.id}: locked just short, unlocked when met`, () => {
      const c = CASES[def.id];
      expect(isAchievementComplete(def, c.short())).toBe(false);
      expect(isAchievementComplete(def, c.met())).toBe(true);
      const result = evaluateAchievements(c.met());
      expect(result.state.achievements.unlocked[def.id]).toBeTruthy();
      expect(result.newlyUnlocked).toContain(def.id);
    });

    it(`${def.id}: reports progress within target`, () => {
      const { current, target } = def.progress(CASES[def.id].short());
      expect(target).toBeGreaterThan(0);
      expect(current).toBeGreaterThanOrEqual(0);
      expect(current).toBeLessThan(target);
    });
  }
});

describe("evaluateAchievements", () => {
  it("is idempotent and keeps the same state reference when nothing changes", () => {
    const first = evaluateAchievements({ ...base(), currentWeek: 52 });
    const second = evaluateAchievements(first.state);
    expect(second.newlyUnlocked).toEqual([]);
    expect(second.state).toBe(first.state);
  });

  it("writes rewards to the v2 meta unlock lists", () => {
    const state = {
      ...withStats({ conversions: 1, debtRecoveries: 1 }),
      peakSeniority: "Lead",
      careerHistory: [
        card({ careerGoalId: "climb_to_lead" }),
        card({ careerGoalId: "financial_freedom" }),
        card({ careerGoalId: "full_stack_polyglot" }),
      ],
    };
    state.achievements = {
      ...state.achievements,
      counters: { bugsSquashed: 200, "gradeS:bugSquash:d3": 1, "gradeS:wordRain:d5": 1 },
    };
    const result = evaluateAchievements(state).state;
    expect(result.unlockedBackgrounds).toEqual(
      expect.arrayContaining(["bootcamp-grad", "career-switcher", "prodigy"]),
    );
    expect(result.unlockedModifiers).toContain("recession");
    expect(result.unlockedMinigameVariants).toEqual(
      expect.arrayContaining([
        "bugSquash:nightShift",
        "bugSquash:prodOutage",
        "wordRain:downpour",
      ]),
    );
    expect(result.unlockedThemes).toContain("claymorphism");
    expect(result.unlockedThemes).toContain("liquid-glass");
  });

  it("does not duplicate reward ids", () => {
    const once = evaluateAchievements(withStats({ conversions: 1 })).state;
    const again = evaluateAchievements({
      ...once,
      achievements: { ...once.achievements, unlocked: {} },
    }).state;
    expect(again.unlockedBackgrounds.filter((b) => b === "bootcamp-grad")).toHaveLength(1);
  });

  it("unlocks a theme only through its achievement, one per theme", () => {
    const themes = ALL_THEME_IDS.filter((id) => id !== "dark" && id !== "light");
    expect(themes).toHaveLength(8);
    for (const id of themes) {
      expect(getAchievementForTheme(id)?.reward).toEqual({ kind: "theme", id });
    }
    expect(evaluateAchievements(base()).state.unlockedThemes).toEqual(["dark", "light"]);
  });

  it("migrates existing players: owned themes mark their achievement silently", () => {
    const legacy = { ...base(), unlockedThemes: ["dark", "light", "dracula", "monokai"] as PersistedGameState["unlockedThemes"] };
    const result = evaluateAchievements(legacy);
    expect(result.newlyUnlocked).toEqual([]);
    expect(result.state.achievements.unlocked.oneYearIn).toBeTruthy();
    expect(result.state.achievements.unlocked.student).toBeTruthy();
    expect(result.state.unlockedThemes).toEqual(legacy.unlockedThemes);
  });

  it("keeps all 10 themes across run resets and persistence migration", () => {
    const full = evaluateAchievements({
      ...base(),
      currentWeek: 52,
      totalTasksCompleted: 10,
      promotionsEarned: 1,
      peakSeniority: "Lead",
      player: {
        ...base().player,
        money: 30000,
        completedCoursesIds: ["a", "b", "c"],
        ownedPassiveItemsIds: ["1", "2", "3", "4", "5"],
      },
      activeScorecard: card(),
    });
    expect(full.state.unlockedThemes).toHaveLength(10);
    const reset = resetCareerRunState(full.state, { startImmediately: true });
    expect(new Set(reset.unlockedThemes)).toEqual(new Set(ALL_THEME_IDS));
    expect(reset.achievements.unlocked).toEqual(full.state.achievements.unlocked);
    const migrated = migratePersistedState(
      { ...reset, unlockedThemes: [...reset.unlockedThemes, "ghost"] },
      PERSISTENCE_VERSION,
    );
    expect(new Set(migrated.unlockedThemes)).toEqual(new Set(ALL_THEME_IDS));
    expect(migrated.achievements.unlocked).toEqual(full.state.achievements.unlocked);
  });

  it("keeps run-tracking stats through persistence migration", () => {
    const s = withStats({ finalWeekTasks: 3, duckTasks: 2, firedWeek: 7 });
    const migrated = migratePersistedState(s, PERSISTENCE_VERSION);
    expect(migrated.stats.finalWeekTasks).toBe(3);
    expect(migrated.stats.duckTasks).toBe(2);
    expect(migrated.stats.firedWeek).toBe(7);
  });

  it("looks definitions and themes up", () => {
    expect(getAchievementDefinition("climber")?.reward).toEqual({
      kind: "theme",
      id: "neo-brutalism",
    });
    expect(getAchievementDefinition("nope")).toBeUndefined();
    expect(isValidThemeId("dracula")).toBe(true);
    expect(isValidThemeId("ghost")).toBe(false);
    expect(ACHIEVEMENT_TARGETS.oneYearWeeks).toBe(52);
  });
});
