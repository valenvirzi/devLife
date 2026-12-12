import {
  BASE_WEEKLY_LIVING_EXPENSES,
  DEFAULT_CAREER_GOAL_ID,
  DEFAULT_LANGUAGE,
  DEFAULT_THEME,
  DEFAULT_UNLOCKED_THEMES,
  createInitialPersistedState,
  createInitialPlayer,
  createInitialRunState,
  type CareerRunState,
  type CrossRunMetaState,
  type PersistedGameState,
  type SupportedLanguage,
} from "./initialRun";
import type { CareerGoalId, CareerRunStatus } from "./interfaces/CareerGoal";
import type { CareerScorecard } from "./interfaces/CareerScorecard";
import type { Course } from "./interfaces/Course";
import type { FinalProject } from "./interfaces/FinalProject";
import type { ConversionOffer, Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";
import type {
  PendingRandomEvent,
  RandomEventHistoryState,
} from "./interfaces/RandomEvent";
import type { Task } from "./interfaces/Task";
import type { ThemeId } from "./interfaces/Theme";

export const GAME_STORAGE_KEY = "dev-life-game-state";
export const PERSISTENCE_VERSION = 1;

export interface StoredEnvelope {
  state: unknown;
  version: number;
}

export interface RawStringStorage {
  getItem: (name: string) => string | null;
  setItem: (name: string, value: string) => void;
  removeItem: (name: string) => void;
}

export interface VersionedPersistStorage<S = PersistedGameState> {
  getItem: (name: string) => { state: S; version: number } | null;
  setItem: (name: string, value: { state: S; version?: number }) => void;
  removeItem: (name: string) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseStoredEnvelope(rawJson: string | null): StoredEnvelope | null {
  if (!rawJson) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  if ("state" in parsed) {
    const version =
      typeof parsed.version === "number" && !Number.isNaN(parsed.version)
        ? parsed.version
        : 0;
    return {
      state: parsed.state,
      version,
    };
  }

  // Bare unversioned payload without Zustand envelope wrapper
  return {
    state: parsed,
    version: 0,
  };
}

function sanitizeLanguage(value: unknown): SupportedLanguage {
  return value === "en" || value === "es" ? value : DEFAULT_LANGUAGE;
}

function sanitizeUnlockedThemes(value: unknown): ThemeId[] {
  const validExtras = Array.isArray(value)
    ? value.filter(
        (item): item is ThemeId =>
          typeof item === "string" && item.trim().length > 0,
      )
    : [];

  return Array.from(new Set([...DEFAULT_UNLOCKED_THEMES, ...validExtras]));
}

function sanitizeTheme(value: unknown, unlockedThemes: ThemeId[]): ThemeId {
  if (
    typeof value === "string" &&
    value.trim().length > 0 &&
    unlockedThemes.includes(value)
  ) {
    return value;
  }
  return DEFAULT_THEME;
}

function sanitizeCareerGoalId(value: unknown): CareerGoalId {
  if (
    value === "climb_to_lead" ||
    value === "financial_freedom" ||
    value === "full_stack_polyglot"
  ) {
    return value;
  }
  return DEFAULT_CAREER_GOAL_ID;
}

function sanitizeCareerRunStatus(
  value: unknown,
  isFirstTime: boolean,
): CareerRunStatus {
  if (
    value === "setup" ||
    value === "active" ||
    value === "completed" ||
    value === "failed"
  ) {
    return value;
  }
  return isFirstTime ? "setup" : "active";
}

function isCareerScorecard(value: unknown): value is CareerScorecard {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.playerName === "string" &&
    typeof value.completedAt === "string" &&
    typeof value.outcome === "string" &&
    typeof value.grade === "string" &&
    typeof value.weeksPlayed === "number" &&
    typeof value.peakSeniority === "string" &&
    typeof value.netWorth === "number" &&
    typeof value.highestLevel === "number" &&
    typeof value.tasksCompleted === "number" &&
    typeof value.coursesCompleted === "number"
  );
}

function cloneCareerScorecard(entry: CareerScorecard): CareerScorecard {
  const cloned: CareerScorecard = {
    id: entry.id,
    playerName: entry.playerName,
    completedAt: entry.completedAt,
    outcome: entry.outcome,
    grade: entry.grade,
    weeksPlayed: entry.weeksPlayed,
    peakSeniority: entry.peakSeniority,
    netWorth: entry.netWorth,
    highestLevel: entry.highestLevel,
    tasksCompleted: entry.tasksCompleted,
    coursesCompleted: entry.coursesCompleted,
  };
  if (entry.careerGoalId) {
    cloned.careerGoalId = sanitizeCareerGoalId(entry.careerGoalId);
  }
  if (typeof entry.peakSalary === "number" && Number.isFinite(entry.peakSalary)) {
    cloned.peakSalary = entry.peakSalary;
  }
  if (Array.isArray(entry.acquiredPerks)) {
    cloned.acquiredPerks = entry.acquiredPerks.filter(
      (id): id is string => typeof id === "string",
    );
  }
  return cloned;
}

function sanitizeMetaState(raw: Record<string, unknown>): CrossRunMetaState {
  const unlockedThemes = sanitizeUnlockedThemes(raw.unlockedThemes);
  const careerHistory = Array.isArray(raw.careerHistory)
    ? raw.careerHistory.filter(isCareerScorecard).map(cloneCareerScorecard)
    : [];

  return {
    careerHistory,
    unlockedThemes,
    language: sanitizeLanguage(raw.language),
    theme: sanitizeTheme(raw.theme, unlockedThemes),
    hasReadStorageWarning:
      typeof raw.hasReadStorageWarning === "boolean"
        ? raw.hasReadStorageWarning
        : false,
  };
}

function sanitizeNumberRecord(
  value: unknown,
  fallback: Record<string, number>,
): Record<string, number> {
  if (!isRecord(value)) return { ...fallback };
  const result: Record<string, number> = { ...fallback };
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "number" && Number.isFinite(entry)) {
      result[key] = entry;
    }
  }
  return result;
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function sanitizePlayer(value: unknown): Player | null {
  if (!isRecord(value)) return null;
  const fallback = createInitialPlayer();
  const rawSkills = isRecord(value.skills) ? value.skills : {};

  return {
    name:
      typeof value.name === "string" && value.name.trim().length > 0
        ? value.name
        : fallback.name,
    age:
      typeof value.age === "number" && Number.isFinite(value.age)
        ? value.age
        : fallback.age,
    money:
      typeof value.money === "number" && Number.isFinite(value.money)
        ? value.money
        : fallback.money,
    level:
      typeof value.level === "number" && Number.isFinite(value.level)
        ? value.level
        : fallback.level,
    currentXp:
      typeof value.currentXp === "number" && Number.isFinite(value.currentXp)
        ? value.currentXp
        : fallback.currentXp,
    pendingUpgrades:
      typeof value.pendingUpgrades === "number" &&
      Number.isFinite(value.pendingUpgrades)
        ? value.pendingUpgrades
        : fallback.pendingUpgrades,
    acquiredPerks: sanitizeStringArray(value.acquiredPerks),
    currentFocus:
      typeof value.currentFocus === "number" &&
      Number.isFinite(value.currentFocus)
        ? value.currentFocus
        : fallback.currentFocus,
    focusMax:
      typeof value.focusMax === "number" && Number.isFinite(value.focusMax)
        ? value.focusMax
        : fallback.focusMax,
    currentEnergy:
      typeof value.currentEnergy === "number" &&
      Number.isFinite(value.currentEnergy)
        ? value.currentEnergy
        : fallback.currentEnergy,
    energyMax:
      typeof value.energyMax === "number" && Number.isFinite(value.energyMax)
        ? value.energyMax
        : fallback.energyMax,
    focusRecovery:
      typeof value.focusRecovery === "number" &&
      Number.isFinite(value.focusRecovery)
        ? value.focusRecovery
        : fallback.focusRecovery,
    energyRecovery:
      typeof value.energyRecovery === "number" &&
      Number.isFinite(value.energyRecovery)
        ? value.energyRecovery
        : fallback.energyRecovery,
    learningSkills:
      typeof value.learningSkills === "number" &&
      Number.isFinite(value.learningSkills)
        ? value.learningSkills
        : fallback.learningSkills,
    programmingSkills:
      typeof value.programmingSkills === "number" &&
      Number.isFinite(value.programmingSkills)
        ? value.programmingSkills
        : fallback.programmingSkills,
    softSkills:
      typeof value.softSkills === "number" && Number.isFinite(value.softSkills)
        ? value.softSkills
        : fallback.softSkills,
    goodFitChance:
      typeof value.goodFitChance === "number" &&
      Number.isFinite(value.goodFitChance)
        ? value.goodFitChance
        : fallback.goodFitChance,
    maxJobSearchResults:
      typeof value.maxJobSearchResults === "number" &&
      Number.isFinite(value.maxJobSearchResults)
        ? value.maxJobSearchResults
        : fallback.maxJobSearchResults,
    maxJobSearchTries:
      typeof value.maxJobSearchTries === "number" &&
      Number.isFinite(value.maxJobSearchTries)
        ? value.maxJobSearchTries
        : fallback.maxJobSearchTries,
    jobExpirationReductionFactor:
      typeof value.jobExpirationReductionFactor === "number" &&
      Number.isFinite(value.jobExpirationReductionFactor)
        ? value.jobExpirationReductionFactor
        : fallback.jobExpirationReductionFactor,
    bookmarkedJobsLimit:
      typeof value.bookmarkedJobsLimit === "number" &&
      Number.isFinite(value.bookmarkedJobsLimit)
        ? value.bookmarkedJobsLimit
        : fallback.bookmarkedJobsLimit,
    experience:
      typeof value.experience === "number" && Number.isFinite(value.experience)
        ? value.experience
        : fallback.experience,
    currentJobTenure:
      typeof value.currentJobTenure === "number" &&
      Number.isFinite(value.currentJobTenure)
        ? value.currentJobTenure
        : undefined,
    boughtCoursesIds: sanitizeStringArray(value.boughtCoursesIds),
    completedCoursesIds: sanitizeStringArray(value.completedCoursesIds),
    ownedPassiveItemsIds: sanitizeStringArray(value.ownedPassiveItemsIds),
    ownedConsumableItems: sanitizeNumberRecord(value.ownedConsumableItems, {}),
    acquaintancesIds: sanitizeStringArray(value.acquaintancesIds),
    friendsIds: sanitizeStringArray(value.friendsIds),
    skills: {
      languages: sanitizeNumberRecord(
        rawSkills.languages,
        fallback.skills.languages,
      ),
      frameworks: sanitizeNumberRecord(
        rawSkills.frameworks,
        fallback.skills.frameworks,
      ),
      specializations: sanitizeNumberRecord(
        rawSkills.specializations,
        fallback.skills.specializations,
      ),
    },
  };
}

function sanitizePendingRandomEvent(value: unknown): PendingRandomEvent | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.eventId === "string" &&
    value.eventId.trim().length > 0 &&
    typeof value.triggeredWeek === "number" &&
    Number.isFinite(value.triggeredWeek)
  ) {
    return {
      eventId: value.eventId,
      triggeredWeek: value.triggeredWeek,
    };
  }
  return null;
}

function sanitizeRandomEventState(value: unknown): RandomEventHistoryState {
  if (!isRecord(value)) {
    return {
      weeksSinceLastEvent: 0,
      recentEventIds: [],
      pendingEvent: null,
    };
  }

  return {
    weeksSinceLastEvent:
      typeof value.weeksSinceLastEvent === "number" &&
      Number.isFinite(value.weeksSinceLastEvent) &&
      value.weeksSinceLastEvent >= 0
        ? Math.floor(value.weeksSinceLastEvent)
        : 0,
    recentEventIds: sanitizeStringArray(value.recentEventIds),
    pendingEvent: sanitizePendingRandomEvent(value.pendingEvent),
  };
}

function sanitizeRunState(raw: Record<string, unknown>): CareerRunState {
  const player = sanitizePlayer(raw.player);
  if (!player) {
    return createInitialRunState();
  }

  const isFirstTime =
    typeof raw.isFirstTime === "boolean" ? raw.isFirstTime : true;
  const currentJob = isRecord(raw.currentJob)
    ? (raw.currentJob as unknown as Job)
    : null;
  const currentJobCompletedTasks =
    typeof raw.currentJobCompletedTasks === "number" &&
    Number.isFinite(raw.currentJobCompletedTasks) &&
    raw.currentJobCompletedTasks >= 0
      ? Math.floor(raw.currentJobCompletedTasks)
      : 0;

  return {
    isFirstTime,
    careerGoalId: sanitizeCareerGoalId(raw.careerGoalId),
    runStatus: sanitizeCareerRunStatus(raw.runStatus, isFirstTime),
    isEndlessMode:
      typeof raw.isEndlessMode === "boolean" ? raw.isEndlessMode : false,
    consecutiveZeroFocusWeeks:
      typeof raw.consecutiveZeroFocusWeeks === "number" &&
      Number.isFinite(raw.consecutiveZeroFocusWeeks) &&
      raw.consecutiveZeroFocusWeeks >= 0
        ? Math.floor(raw.consecutiveZeroFocusWeeks)
        : 0,
    consecutiveDebtWeeks:
      typeof raw.consecutiveDebtWeeks === "number" &&
      Number.isFinite(raw.consecutiveDebtWeeks) &&
      raw.consecutiveDebtWeeks >= 0
        ? Math.floor(raw.consecutiveDebtWeeks)
        : 0,
    peakSeniority:
      typeof raw.peakSeniority === "string" && raw.peakSeniority.trim().length > 0
        ? raw.peakSeniority
        : (currentJob?.seniorityLevel ?? "Unemployed"),
    peakSalary:
      typeof raw.peakSalary === "number" &&
      Number.isFinite(raw.peakSalary) &&
      raw.peakSalary >= 0
        ? raw.peakSalary
        : (currentJob?.salary ?? 0),
    totalTasksCompleted:
      typeof raw.totalTasksCompleted === "number" &&
      Number.isFinite(raw.totalTasksCompleted) &&
      raw.totalTasksCompleted >= 0
        ? Math.floor(raw.totalTasksCompleted)
        : currentJobCompletedTasks,
    promotionsEarned:
      typeof raw.promotionsEarned === "number" &&
      Number.isFinite(raw.promotionsEarned) &&
      raw.promotionsEarned >= 0
        ? Math.floor(raw.promotionsEarned)
        : 0,
    activeScorecard: isCareerScorecard(raw.activeScorecard)
      ? cloneCareerScorecard(raw.activeScorecard)
      : null,
    hasRecordedRunScorecard:
      typeof raw.hasRecordedRunScorecard === "boolean"
        ? raw.hasRecordedRunScorecard
        : false,
    player,
    currentWeek:
      typeof raw.currentWeek === "number" && Number.isFinite(raw.currentWeek)
        ? raw.currentWeek
        : 0,
    currentJobSearchTries:
      typeof raw.currentJobSearchTries === "number" &&
      Number.isFinite(raw.currentJobSearchTries)
        ? raw.currentJobSearchTries
        : 0,
    currentJob,
    currentJobTask: isRecord(raw.currentJobTask)
      ? (raw.currentJobTask as unknown as Task)
      : null,
    currentJobMissedTasks:
      typeof raw.currentJobMissedTasks === "number" &&
      Number.isFinite(raw.currentJobMissedTasks) &&
      raw.currentJobMissedTasks >= 0
        ? Math.floor(raw.currentJobMissedTasks)
        : 0,
    currentJobCompletedTasks,
    promotionCooldownWeeks:
      typeof raw.promotionCooldownWeeks === "number" &&
      Number.isFinite(raw.promotionCooldownWeeks) &&
      raw.promotionCooldownWeeks >= 0
        ? Math.floor(raw.promotionCooldownWeeks)
        : 0,
    pendingConversionOffer:
      isRecord(raw.pendingConversionOffer) &&
      isRecord(raw.pendingConversionOffer.offeredJob)
        ? (raw.pendingConversionOffer as unknown as ConversionOffer)
        : null,
    availableJobs: Array.isArray(raw.availableJobs)
      ? (raw.availableJobs.filter(isRecord) as unknown as Job[])
      : [],
    currentCourse: isRecord(raw.currentCourse)
      ? (raw.currentCourse as unknown as Course)
      : null,
    currentCourseFinalProject: isRecord(raw.currentCourseFinalProject)
      ? (raw.currentCourseFinalProject as unknown as FinalProject)
      : null,
    weeklyExpenses:
      typeof raw.weeklyExpenses === "number" &&
      Number.isFinite(raw.weeklyExpenses)
        ? raw.weeklyExpenses
        : BASE_WEEKLY_LIVING_EXPENSES,
    randomEvents: sanitizeRandomEventState(raw.randomEvents),
    pendingPerkDraft: (() => {
      if (!Array.isArray(raw.pendingPerkDraft)) return null;
      const sanitized = sanitizeStringArray(raw.pendingPerkDraft);
      return sanitized.length > 0 ? sanitized : null;
    })(),
  };
}

export function extractPersistedState(
  state: PersistedGameState,
): PersistedGameState {
  return {
    // Active Career Run state
    isFirstTime: state.isFirstTime,
    careerGoalId: state.careerGoalId,
    runStatus: state.runStatus,
    isEndlessMode: state.isEndlessMode,
    consecutiveZeroFocusWeeks: state.consecutiveZeroFocusWeeks,
    consecutiveDebtWeeks: state.consecutiveDebtWeeks,
    peakSeniority: state.peakSeniority,
    peakSalary: state.peakSalary,
    totalTasksCompleted: state.totalTasksCompleted,
    promotionsEarned: state.promotionsEarned,
    activeScorecard: state.activeScorecard,
    hasRecordedRunScorecard: state.hasRecordedRunScorecard,
    player: state.player,
    currentWeek: state.currentWeek,
    currentJobSearchTries: state.currentJobSearchTries,
    currentJob: state.currentJob,
    currentJobTask: state.currentJobTask,
    currentJobMissedTasks: state.currentJobMissedTasks,
    currentJobCompletedTasks: state.currentJobCompletedTasks,
    promotionCooldownWeeks: state.promotionCooldownWeeks,
    pendingConversionOffer: state.pendingConversionOffer,
    availableJobs: state.availableJobs,
    currentCourse: state.currentCourse,
    currentCourseFinalProject: state.currentCourseFinalProject,
    weeklyExpenses: state.weeklyExpenses,
    randomEvents: state.randomEvents,
    pendingPerkDraft: state.pendingPerkDraft,

    // Cross-run Meta state
    careerHistory: state.careerHistory,
    unlockedThemes: state.unlockedThemes,
    language: state.language,
    theme: state.theme,
    hasReadStorageWarning: state.hasReadStorageWarning,
  };
}

export function migratePersistedState(
  persistedState: unknown,
  persistedVersion: number,
): PersistedGameState {
  if (!isRecord(persistedState)) {
    return createInitialPersistedState();
  }

  const meta = sanitizeMetaState(persistedState);

  if (
    typeof persistedVersion !== "number" ||
    Number.isNaN(persistedVersion) ||
    persistedVersion < PERSISTENCE_VERSION
  ) {
    return {
      ...createInitialRunState(),
      ...meta,
    };
  }

  return {
    ...sanitizeRunState(persistedState),
    ...meta,
  };
}

export function mergePersistedState<T extends PersistedGameState>(
  persistedState: unknown,
  currentState: T,
): T {
  if (!isRecord(persistedState)) {
    return currentState;
  }

  const normalized = migratePersistedState(persistedState, PERSISTENCE_VERSION);
  return {
    ...currentState,
    ...normalized,
  };
}

export function createVersionedPersistStorage<S = PersistedGameState>(
  getStorage: () => RawStringStorage,
): VersionedPersistStorage<S> | undefined {
  let storage: RawStringStorage;
  try {
    storage = getStorage();
  } catch {
    return undefined;
  }

  return {
    getItem: (name) => {
      const raw = storage.getItem(name);
      const envelope = parseStoredEnvelope(raw);
      if (!envelope) return null;
      return {
        state: envelope.state as S,
        version: envelope.version,
      };
    },
    setItem: (name, value) => {
      storage.setItem(name, JSON.stringify(value));
    },
    removeItem: (name) => {
      storage.removeItem(name);
    },
  };
}
