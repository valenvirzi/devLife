import { describe, expect, it } from "vitest";
import { createInitialPersistedState } from "./initialRun";
import type { CareerScorecard } from "./interfaces/CareerScorecard";
import {
  GAME_STORAGE_KEY,
  PERSISTENCE_VERSION,
  createVersionedPersistStorage,
  extractPersistedState,
  mergePersistedState,
  migratePersistedState,
  parseStoredEnvelope,
} from "./persistence";

describe("migratePersistedState", () => {
  it("resets pre-v1.0 unversioned saves to balanced rookie stats while preserving valid meta preferences", () => {
    const legacyPreV1Payload = {
      isFirstTime: false,
      hasReadStorageWarning: true,
      player: {
        name: "OldDev",
        age: 990,
        money: 1000,
        level: 3,
        currentXp: 40,
        focusMax: 140,
        energyMax: 140,
        programmingSkills: 70,
        learningSkills: 30,
        softSkills: 50,
        skills: {
          languages: { html: 80, css: 80, javaScript: 90, typeScript: 90 },
          frameworks: { react: 80, tailwind: 80, nextJS: 70 },
          specializations: {
            frontEnd: 90,
            backEnd: 80,
            devOps: 80,
            teamLead: 95,
          },
        },
      },
      currentWeek: 54,
      currentCourseProgress: 42,
      weeklyExpenses: 0,
      achievementsUnlockedIds: ["first_job"],
      language: "es",
      soundVolume: 70,
      musicVolume: 50,
      theme: "light",
      unlockedThemes: ["dark", "light", "monokai"],
    };

    expect(GAME_STORAGE_KEY).toBe("dev-life-game-state");
    expect(PERSISTENCE_VERSION).toBe(2);

    const migrated = migratePersistedState(legacyPreV1Payload, 0);

    // Active run reset to v1.0 rookie stats
    expect(migrated.currentWeek).toBe(0);
    expect(migrated.weeklyExpenses).toBe(40);
    expect(migrated.player.age).toBe(936);
    expect(migrated.player.money).toBe(250);
    expect(migrated.player.energyMax).toBe(100);
    expect(migrated.player.focusMax).toBe(100);
    expect(migrated.player.programmingSkills).toBe(10);
    expect(migrated.player.learningSkills).toBe(10);
    expect(migrated.player.softSkills).toBe(10);
    expect(migrated.player.skills.languages.html).toBe(10);

    // Valid cross-run meta preferences preserved
    expect(migrated.language).toBe("es");
    expect(migrated.theme).toBe("light");
    expect(migrated.unlockedThemes).toEqual(["dark", "light", "monokai"]);
    expect(migrated.hasReadStorageWarning).toBe(true);
    expect(migrated.careerHistory).toEqual([]);

    // Legacy removed fields stripped
    expect("currentCourseProgress" in migrated).toBe(false);
    expect("achievementsUnlockedIds" in migrated).toBe(false);
    expect("soundVolume" in migrated).toBe(false);
    expect("musicVolume" in migrated).toBe(false);
  });

  it("handles null, malformed, or invalid pre-v1.0 payloads cleanly without throwing", () => {
    for (const invalid of [null, undefined, "corrupt", 123, ["bad"], {}]) {
      const result = migratePersistedState(invalid, 0);
      expect(result.player.money).toBe(250);
      expect(result.player.age).toBe(936);
      expect(result.weeklyExpenses).toBe(40);
      expect(result.language).toBe("en");
      expect(result.theme).toBe("dark");
      expect(result.unlockedThemes).toEqual(["dark", "light"]);
      expect(result.careerHistory).toEqual([]);
    }
  });

  it("falls back to default theme if persisted theme is not unlocked or invalid", () => {
    const result = migratePersistedState(
      {
        language: "fr",
        theme: "locked-theme",
        unlockedThemes: ["dark"],
      },
      0,
    );

    expect(result.language).toBe("en");
    expect(result.unlockedThemes).toEqual(["dark", "light"]);
    expect(result.theme).toBe("dark");
  });

  it("migrates v1 saves to v2 without losing valid run or meta state", () => {
    const saved = createInitialPersistedState({ playerName: "Ada" });
    saved.isFirstTime = false;
    saved.currentWeek = 37;
    saved.player.money = 6400;
    saved.language = "es";
    saved.settings = {
      sfxVolume: 64,
      musicVolume: 32,
      masterMuted: true,
      haptics: false,
      reduceMotion: true,
      minigamesEnabled: false,
      minigameExtendedTime: true,
      minigameTapAssist: true,
      wordRainInputMode: "auto",
    };

    const migrated = migratePersistedState(saved, 1);

    expect(migrated.currentWeek).toBe(37);
    expect(migrated.player.name).toBe("Ada");
    expect(migrated.player.money).toBe(6400);
    expect(migrated.language).toBe("es");
    expect(migrated.settings).toEqual(saved.settings);
    expect(migrated.backgroundId).toBe("");
    expect(migrated.activeModifiers).toEqual([]);
    expect(migrated.focusStreak).toBe(0);
    expect(migrated.runLog).toEqual([]);
  });

  it("sanitizes garbage v2 meta and run fields to safe defaults", () => {
    const migrated = migratePersistedState(
      {
        settings: {
          sfxVolume: -20,
          musicVolume: 900,
          masterMuted: "yes",
          haptics: null,
        },
        onboarding: {
          completedSteps: ["intro", 42, null],
          dismissedHints: "bad",
          skipped: "yes",
        },
        achievements: {
          unlocked: { first_job: "2026-01-01", broken: 42 },
          counters: { bugsSquashed: 12, garbage: "many" },
        },
        unlockedBackgrounds: ["dev", 3, null],
        minigameBests: { bug_squash: 420, broken: "high" },
        backgroundId: 12,
        activeModifiers: ["hard", null, 3],
        focusStreak: -4,
        minigameStats: {
          rounds: "lots",
          grades: { S: 3, A: -1, B: "bad", C: 2, F: 1 },
          bestStreak: 8,
        },
        runLog: [null, "bad", { week: 4, type: "job" }, { garbage: true }],
        scheduledEvents: [
          { eventId: "chain", dueWeek: 12 },
          { eventId: 3, dueWeek: "soon" },
        ],
        timedUpkeeps: [
          { id: "loan", amount: 25, weeksLeft: 3 },
          { id: "bad", amount: "free", weeksLeft: 4 },
        ],
        stats: {
          decompressCount: -2,
          consumablesUsed: 4,
          companiesWorked: ["A", null, 5],
        },
      },
      2,
    );

    expect(migrated.settings.sfxVolume).toBe(0);
    expect(migrated.settings.musicVolume).toBe(100);
    expect(migrated.settings.masterMuted).toBe(false);
    expect(migrated.settings.haptics).toBe(true);
    expect(migrated.onboarding.completedSteps).toEqual(["intro"]);
    expect(migrated.onboarding.dismissedHints).toEqual([]);
    expect(migrated.onboarding.skipped).toBe(false);
    expect(migrated.achievements.unlocked).toEqual({
      first_job: "2026-01-01",
    });
    expect(migrated.achievements.counters).toEqual({ bugsSquashed: 12 });
    expect(migrated.unlockedBackgrounds).toEqual(["dev"]);
    expect(migrated.minigameBests).toEqual({ bug_squash: 420 });
    expect(migrated.backgroundId).toBe("");
    expect(migrated.activeModifiers).toEqual(["hard"]);
    expect(migrated.focusStreak).toBe(0);
    expect(migrated.minigameStats).toEqual({
      rounds: 0,
      grades: { S: 3, A: 0, B: 0, C: 2, F: 1 },
      bestStreak: 8,
    });
    expect(migrated.runLog).toEqual([{ week: 4, type: "job" }]);
    expect(migrated.scheduledEvents).toEqual([
      { eventId: "chain", dueWeek: 12 },
    ]);
    expect(migrated.timedUpkeeps).toEqual([
      { id: "loan", amount: 25, weeksLeft: 3 },
    ]);
    expect(migrated.stats).toEqual({
      decompressCount: 0,
      consumablesUsed: 4,
      companiesWorked: ["A"],
    });
  });
});

describe("parseStoredEnvelope", () => {
  it("normalizes unversioned Zustand envelopes and bare legacy objects to version 0", () => {
    const missingVersion = parseStoredEnvelope(
      JSON.stringify({ state: { player: { money: 1000 }, language: "es" } }),
    );
    expect(missingVersion).toEqual({
      state: { player: { money: 1000 }, language: "es" },
      version: 0,
    });

    const bareLegacy = parseStoredEnvelope(
      JSON.stringify({ player: { money: 1000 }, theme: "light" }),
    );
    expect(bareLegacy).toEqual({
      state: { player: { money: 1000 }, theme: "light" },
      version: 0,
    });
  });

  it("returns null on empty or corrupted JSON instead of throwing", () => {
    expect(parseStoredEnvelope(null)).toBeNull();
    expect(parseStoredEnvelope("")).toBeNull();
    expect(parseStoredEnvelope("{not-valid-json")).toBeNull();
    expect(parseStoredEnvelope("[]")).toBeNull();
    expect(parseStoredEnvelope("42")).toBeNull();
  });

  it("preserves valid versioned envelopes", () => {
    const envelope = parseStoredEnvelope(
      JSON.stringify({ state: { currentWeek: 12 }, version: 1 }),
    );
    expect(envelope).toEqual({
      state: { currentWeek: 12 },
      version: 1,
    });
  });
});

describe("version 1 persistence round-trip", () => {
  it("preserves active run progress and cross-run meta state on version 1 payloads", () => {
    const scorecard: CareerScorecard = {
      id: "run-42",
      playerName: "Linus",
      completedAt: "2026-06-01T12:00:00.000Z",
      outcome: "career_horizon",
      grade: "S",
      weeksPlayed: 520,
      peakSeniority: "Lead",
      netWorth: 98000,
      highestLevel: 20,
      tasksCompleted: 85,
      coursesCompleted: 18,
    };

    const saved = createInitialPersistedState({ playerName: "Linus" });
    saved.isFirstTime = false;
    saved.currentWeek = 25;
    saved.weeklyExpenses = 120;
    saved.player.money = 3400;
    saved.player.level = 4;
    saved.careerHistory = [scorecard];
    saved.unlockedThemes = ["dark", "light", "dracula"];
    saved.theme = "dracula";
    saved.language = "es";
    saved.hasReadStorageWarning = true;

    const migrated = migratePersistedState(saved, PERSISTENCE_VERSION);

    expect(migrated.isFirstTime).toBe(false);
    expect(migrated.currentWeek).toBe(25);
    expect(migrated.weeklyExpenses).toBe(120);
    expect(migrated.player.name).toBe("Linus");
    expect(migrated.player.money).toBe(3400);
    expect(migrated.player.level).toBe(4);
    expect(migrated.careerHistory).toEqual([scorecard]);
    expect(migrated.unlockedThemes).toEqual(["dark", "light", "dracula"]);
    expect(migrated.theme).toBe("dracula");
    expect(migrated.language).toBe("es");
    expect(migrated.hasReadStorageWarning).toBe(true);
  });

  it("persists randomEvents cooldown, recent history, and pendingEvent across version 1 saves and defaults cleanly when absent", () => {
    const saved = createInitialPersistedState({ playerName: "Ada" });
    saved.randomEvents = {
      weeksSinceLastEvent: 4,
      recentEventIds: ["production_outage", "weekend_hackathon"],
      pendingEvent: {
        eventId: "recruiter_cold_dm",
        triggeredWeek: 12,
      },
    };

    const migrated = migratePersistedState(saved, PERSISTENCE_VERSION);
    expect(migrated.randomEvents).toEqual({
      weeksSinceLastEvent: 4,
      recentEventIds: ["production_outage", "weekend_hackathon"],
      pendingEvent: {
        eventId: "recruiter_cold_dm",
        triggeredWeek: 12,
      },
    });

    // Older v1 payload without randomEvents field defaults cleanly
    const legacyV1WithoutEvents: Record<string, unknown> = { ...saved };
    delete legacyV1WithoutEvents.randomEvents;
    const defaulted = migratePersistedState(
      legacyV1WithoutEvents,
      PERSISTENCE_VERSION,
    );
    expect(defaulted.randomEvents).toEqual({
      weeksSinceLastEvent: 0,
      recentEventIds: [],
      pendingEvent: null,
    });
  });

  it("persists acquiredPerks and pendingPerkDraft across version 1 saves and defaults cleanly when absent", () => {
    const saved = createInitialPersistedState({ playerName: "Ada" });
    saved.player.acquiredPerks = ["deep_reserves", "lucky_break"];
    saved.pendingPerkDraft = ["negotiator", "flow_state", "wide_net"];

    const migrated = migratePersistedState(saved, PERSISTENCE_VERSION);
    expect(migrated.player.acquiredPerks).toEqual([
      "deep_reserves",
      "lucky_break",
    ]);
    expect(migrated.pendingPerkDraft).toEqual([
      "negotiator",
      "flow_state",
      "wide_net",
    ]);

    const legacyV1WithoutPerks: Record<string, unknown> = {
      ...saved,
      player: { ...saved.player },
    };
    delete (legacyV1WithoutPerks.player as Record<string, unknown>)
      .acquiredPerks;
    delete legacyV1WithoutPerks.pendingPerkDraft;

    const defaulted = migratePersistedState(
      legacyV1WithoutPerks,
      PERSISTENCE_VERSION,
    );
    expect(defaulted.player.acquiredPerks).toEqual([]);
    expect(defaulted.pendingPerkDraft).toBeNull();
  });

  it("extracts only serializable run and meta fields without store actions", () => {
    const storeLike = {
      ...createInitialPersistedState({ playerName: "Grace" }),
      ephemeralFlag: true,
      resetGame: () => {},
    };

    const extracted = extractPersistedState(storeLike);

    expect(extracted.player.name).toBe("Grace");
    expect(extracted.weeklyExpenses).toBe(40);
    expect(extracted.careerHistory).toEqual([]);
    expect("resetGame" in extracted).toBe(false);
    expect("ephemeralFlag" in extracted).toBe(false);
  });

  it("merges hydrated v1 state into current store state without clobbering actions", () => {
    const action = () => "alive";
    const currentStore = {
      ...createInitialPersistedState(),
      sampleAction: action,
    };

    const hydrated = createInitialPersistedState({ playerName: "Ada" });
    hydrated.currentWeek = 14;
    hydrated.unlockedThemes = ["dark", "light", "monokai"];
    hydrated.theme = "monokai";

    const merged = mergePersistedState(hydrated, currentStore);

    expect(merged.sampleAction).toBe(action);
    expect(merged.player.name).toBe("Ada");
    expect(merged.currentWeek).toBe(14);
    expect(merged.theme).toBe("monokai");
    expect(merged.unlockedThemes).toEqual(["dark", "light", "monokai"]);
  });

  it("adapts raw StateStorage to normalize unversioned and corrupted entries safely", () => {
    const backing = new Map<string, string>();
    const storage = createVersionedPersistStorage(() => ({
      getItem: (key) => backing.get(key) ?? null,
      setItem: (key, value) => {
        backing.set(key, value);
      },
      removeItem: (key) => {
        backing.delete(key);
      },
    }));

    expect(storage).toBeDefined();

    // Unversioned Zustand payload (missing version)
    backing.set(
      GAME_STORAGE_KEY,
      JSON.stringify({ state: { language: "es", player: { money: 1000 } } }),
    );
    expect(storage?.getItem(GAME_STORAGE_KEY)).toEqual({
      state: { language: "es", player: { money: 1000 } },
      version: 0,
    });

    // Corrupted JSON
    backing.set(GAME_STORAGE_KEY, "{broken");
    expect(storage?.getItem(GAME_STORAGE_KEY)).toBeNull();

    // Writing a version 1 envelope
    const initial = createInitialPersistedState();
    storage?.setItem(GAME_STORAGE_KEY, {
      state: initial,
      version: PERSISTENCE_VERSION,
    });
    const roundTripped = storage?.getItem(GAME_STORAGE_KEY);
    expect(roundTripped).toEqual({
      state: initial,
      version: PERSISTENCE_VERSION,
    });
  });

  it("preserves both upgraded v2 scorecards and legacy scorecards without optional fields", () => {
    expect(PERSISTENCE_VERSION).toBe(2);
    const saved = createInitialPersistedState({ playerName: "Ada" });
    saved.careerHistory = [
      {
        id: "v2-run",
        playerName: "Ada",
        completedAt: "2026-12-16T00:00:00.000Z",
        outcome: "goal_achieved",
        careerGoalId: "climb_to_lead",
        grade: "S",
        weeksPlayed: 130,
        peakSeniority: "Lead",
        netWorth: 42000,
        highestLevel: 12,
        tasksCompleted: 30,
        coursesCompleted: 6,
        backgroundId: "student_hustler",
        activeModifiers: ["inflation"],
        minigameStats: {
          rounds: 10,
          grades: { S: 4, A: 3, B: 2, C: 1, F: 0 },
          bestStreak: 5,
        },
        runLog: [
          { week: 10, type: "promotion", company: "Boogle", seniority: "Junior", salaryRaise: 100 },
        ],
      },
      {
        id: "legacy-run",
        playerName: "LegacyDev",
        completedAt: "2026-01-01T00:00:00.000Z",
        outcome: "burnout",
        grade: "C",
        weeksPlayed: 40,
        peakSeniority: "Intern",
        netWorth: 500,
        highestLevel: 2,
        tasksCompleted: 5,
        coursesCompleted: 1,
      },
    ];

    const migrated = migratePersistedState(saved, PERSISTENCE_VERSION);
    expect(migrated.careerHistory).toHaveLength(2);
    expect(migrated.careerHistory[0].backgroundId).toBe("student_hustler");
    expect(migrated.careerHistory[0].activeModifiers).toEqual(["inflation"]);
    expect(migrated.careerHistory[0].minigameStats?.rounds).toBe(10);
    expect(migrated.careerHistory[0].runLog).toHaveLength(1);
    expect(migrated.careerHistory[1].id).toBe("legacy-run");
    expect(migrated.careerHistory[1].runLog).toBeUndefined();
    expect(migrated.careerHistory[1].backgroundId).toBeUndefined();
  });
});
