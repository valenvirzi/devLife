import type { CareerGoalId, CareerRunStatus } from "./interfaces/CareerGoal";
import type { CareerScorecard } from "./interfaces/CareerScorecard";
import type { Course } from "./interfaces/Course";
import type { FinalProject } from "./interfaces/FinalProject";
import type { ConversionOffer, Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";
import type { RandomEventHistoryState } from "./interfaces/RandomEvent";
import type { Task } from "./interfaces/Task";
import type { ThemeId } from "./interfaces/Theme";
import type {
  AchievementsState,
  GameSettings,
  MinigameStats,
  OnboardingState,
  RunLogEntry,
  RunStats,
  ScheduledEvent,
  TimedUpkeep,
} from "./interfaces/Persistence";

import {
  applyBackgroundToPlayer,
  getBackgroundTimedUpkeeps,
  sumTimedUpkeeps,
} from "./runSetup";

export type SupportedLanguage = "en" | "es";

export const BASE_WEEKLY_LIVING_EXPENSES = 40;
export const INITIAL_PLAYER_AGE_WEEKS = 936; // 18 years in weeks
export const INITIAL_PLAYER_MONEY = 250;
export const INITIAL_SKILL_LEVEL = 10;
export const INITIAL_VITAL_MAX = 100;
export const INITIAL_VITAL_RECOVERY = 15;
export const DEFAULT_UNLOCKED_THEMES: readonly ThemeId[] = ["dark", "light"];
export const DEFAULT_THEME: ThemeId = "dark";
export const DEFAULT_LANGUAGE: SupportedLanguage = "en";
export const DEFAULT_CAREER_GOAL_ID: CareerGoalId = "climb_to_lead";

export interface CareerRunState {
  isFirstTime: boolean;
  careerGoalId: CareerGoalId;
  runStatus: CareerRunStatus;
  isEndlessMode: boolean;
  consecutiveZeroFocusWeeks: number;
  consecutiveDebtWeeks: number;
  peakSeniority: string;
  peakSalary: number;
  totalTasksCompleted: number;
  promotionsEarned: number;
  activeScorecard: CareerScorecard | null;
  hasRecordedRunScorecard: boolean;
  player: Player;
  currentWeek: number;
  currentJobSearchTries: number;
  currentJob: Job | null;
  currentJobTask: Task | null;
  currentJobMissedTasks: number;
  currentJobCompletedTasks: number;
  promotionCooldownWeeks: number;
  pendingConversionOffer: ConversionOffer | null;
  availableJobs: Job[];
  currentCourse: Course | null;
  currentCourseFinalProject: FinalProject | null;
  weeklyExpenses: number;
  randomEvents: RandomEventHistoryState;
  pendingPerkDraft: string[] | null;
  perkDraftRerolled?: boolean;
  backgroundId: string;
  activeModifiers: string[];
  focusStreak: number;
  minigameStats: MinigameStats;
  runLog: RunLogEntry[];
  scheduledEvents: ScheduledEvent[];
  timedUpkeeps: TimedUpkeep[];
  stats: RunStats;
}

export interface CrossRunMetaState {
  careerHistory: CareerScorecard[];
  unlockedThemes: ThemeId[];
  language: SupportedLanguage;
  theme: ThemeId;
  hasReadStorageWarning: boolean;
  settings: GameSettings;
  onboarding: OnboardingState;
  achievements: AchievementsState;
  unlockedBackgrounds: string[];
  unlockedModifiers: string[];
  unlockedMinigameVariants: string[];
  minigameBests: Record<string, number>;
}

export type PersistedGameState = CareerRunState & CrossRunMetaState;

export interface InitialRunOptions {
  backgroundId?: string;
  activeModifiers?: string[];
  playerName?: string;
  careerGoalId?: CareerGoalId;
  startImmediately?: boolean;
}

export function createInitialPlayer(name?: string): Player {
  const trimmedName = name?.trim();

  return {
    name: trimmedName && trimmedName.length > 0 ? trimmedName : "Player",
    age: INITIAL_PLAYER_AGE_WEEKS,
    money: INITIAL_PLAYER_MONEY,
    level: 1,
    currentXp: 0,
    pendingUpgrades: 0,
    acquiredPerks: [],
    currentFocus: INITIAL_VITAL_MAX,
    focusMax: INITIAL_VITAL_MAX,
    currentEnergy: INITIAL_VITAL_MAX,
    energyMax: INITIAL_VITAL_MAX,
    focusRecovery: INITIAL_VITAL_RECOVERY,
    energyRecovery: INITIAL_VITAL_RECOVERY,
    learningSkills: INITIAL_SKILL_LEVEL,
    programmingSkills: INITIAL_SKILL_LEVEL,
    softSkills: INITIAL_SKILL_LEVEL,
    goodFitChance: 0.3,
    maxJobSearchResults: 3,
    maxJobSearchTries: 2,
    jobExpirationReductionFactor: 0,
    bookmarkedJobsLimit: 3,
    experience: 0,
    skills: {
      languages: {
        html: INITIAL_SKILL_LEVEL,
        css: INITIAL_SKILL_LEVEL,
        javaScript: INITIAL_SKILL_LEVEL,
        typeScript: INITIAL_SKILL_LEVEL,
        sql: INITIAL_SKILL_LEVEL,
        java: INITIAL_SKILL_LEVEL,
        python: INITIAL_SKILL_LEVEL,
      },
      frameworks: {
        react: INITIAL_SKILL_LEVEL,
        tailwind: INITIAL_SKILL_LEVEL,
        nextJS: INITIAL_SKILL_LEVEL,
        spring: INITIAL_SKILL_LEVEL,
        django: INITIAL_SKILL_LEVEL,
        node: INITIAL_SKILL_LEVEL,
      },
      specializations: {
        frontEnd: INITIAL_SKILL_LEVEL,
        backEnd: INITIAL_SKILL_LEVEL,
        teamLead: INITIAL_SKILL_LEVEL,
      },
    },
    currentJobTenure: undefined,
    boughtCoursesIds: [],
    completedCoursesIds: [],
    ownedPassiveItemsIds: [],
    ownedConsumableItems: {},
  };
}

export function createInitialRunState(
  options?: InitialRunOptions,
): CareerRunState {
  const startImmediately = options?.startImmediately ?? false;
  const backgroundId = options?.backgroundId ?? "";
  const timedUpkeeps = getBackgroundTimedUpkeeps(backgroundId);
  const player = applyBackgroundToPlayer(
    createInitialPlayer(options?.playerName),
    backgroundId,
  );

  return {
    isFirstTime: !startImmediately,
    careerGoalId: options?.careerGoalId ?? DEFAULT_CAREER_GOAL_ID,
    runStatus: startImmediately ? "active" : "setup",
    isEndlessMode: false,
    consecutiveZeroFocusWeeks: 0,
    consecutiveDebtWeeks: 0,
    peakSeniority: "Unemployed",
    peakSalary: 0,
    totalTasksCompleted: 0,
    promotionsEarned: 0,
    activeScorecard: null,
    hasRecordedRunScorecard: false,
    player,
    currentWeek: 0,
    currentJobSearchTries: 0,
    currentJob: null,
    currentJobTask: null,
    currentJobMissedTasks: 0,
    currentJobCompletedTasks: 0,
    promotionCooldownWeeks: 0,
    pendingConversionOffer: null,
    availableJobs: [],
    currentCourse: null,
    currentCourseFinalProject: null,
    weeklyExpenses: BASE_WEEKLY_LIVING_EXPENSES + sumTimedUpkeeps(timedUpkeeps),
    randomEvents: {
      weeksSinceLastEvent: 0,
      recentEventIds: [],
      pendingEvent: null,
    },
    pendingPerkDraft: null,
    backgroundId,
    activeModifiers: [...(options?.activeModifiers ?? [])],
    focusStreak: 0,
    minigameStats: {
      rounds: 0,
      grades: { S: 0, A: 0, B: 0, C: 0, F: 0 },
      bestStreak: 0,
    },
    runLog: [],
    scheduledEvents: [],
    timedUpkeeps,
    stats: {
      decompressCount: 0,
      consumablesUsed: 0,
      companiesWorked: [],
      startingSkills: {
        programmingSkills: player.programmingSkills,
        softSkills: player.softSkills,
        learningSkills: player.learningSkills,
        specializations: { ...player.skills.specializations },
        languages: { ...player.skills.languages },
        frameworks: { ...player.skills.frameworks },
      },
    },
  };
}

export function createInitialMetaState(): CrossRunMetaState {
  return {
    careerHistory: [],
    unlockedThemes: [...DEFAULT_UNLOCKED_THEMES],
    language: DEFAULT_LANGUAGE,
    theme: DEFAULT_THEME,
    hasReadStorageWarning: false,
    settings: {
      sfxVolume: 70,
      musicVolume: 50,
      masterMuted: false,
      haptics: true,
      reduceMotion: false,
      minigamesEnabled: true,
      minigameExtendedTime: false,
      minigameTapAssist: false,
      wordRainInputMode: "auto",
    },
    onboarding: {
      completedSteps: [],
      dismissedHints: [],
      skipped: false,
    },
    achievements: {
      unlocked: {},
      counters: {},
    },
    unlockedBackgrounds: [],
    unlockedModifiers: [],
    unlockedMinigameVariants: [],
    minigameBests: {},
  };
}

export function createInitialPersistedState(
  options?: InitialRunOptions,
): PersistedGameState {
  return {
    ...createInitialRunState(options),
    ...createInitialMetaState(),
  };
}

export function resetCareerRunState(
  state: PersistedGameState,
  options?: InitialRunOptions,
): PersistedGameState {
  const preservedThemes = Array.from(
    new Set([...DEFAULT_UNLOCKED_THEMES, ...state.unlockedThemes]),
  );

  return {
    ...createInitialRunState(options),
    careerHistory: state.careerHistory.map((entry) => ({
      ...entry,
      ...(entry.acquiredPerks ? { acquiredPerks: [...entry.acquiredPerks] } : {}),
    })),
    unlockedThemes: preservedThemes,
    language: state.language,
    theme: state.theme,
    hasReadStorageWarning: state.hasReadStorageWarning,
    settings: {
      ...state.settings,
    },
    onboarding: {
      completedSteps: [...state.onboarding.completedSteps],
      dismissedHints: [...state.onboarding.dismissedHints],
      skipped: state.onboarding.skipped,
    },
    achievements: {
      unlocked: { ...state.achievements.unlocked },
      counters: { ...state.achievements.counters },
    },
    unlockedBackgrounds: [...state.unlockedBackgrounds],
    unlockedModifiers: [...state.unlockedModifiers],
    unlockedMinigameVariants: [...state.unlockedMinigameVariants],
    minigameBests: { ...state.minigameBests },
  };
}
