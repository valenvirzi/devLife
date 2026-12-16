import type { Player } from "./interfaces/Player";
import type { TimedUpkeep } from "./interfaces/Persistence";

/**
 * Backgrounds and Challenge Modifiers (GDD 04). Pure definitions: a Background
 * shifts the *start* of a run, a Modifier makes the run harder for score.
 * Both are applied through `createInitialRunState` options; Modifiers are read
 * by the engine paths they affect through `runModifiers`.
 */

export const DEFAULT_BACKGROUND_ID = "self-taught";
const WEEKS_PER_YEAR = 52;

export interface BackgroundDefinition {
  id: string;
  /** Available without an Achievement. */
  defaultUnlocked: boolean;
  /** Achievement id that rewards this Background (for the locked hint). */
  unlockAchievementId?: string;
  startMoney?: number;
  /** Core attribute starting levels. */
  learningSkills?: number;
  programmingSkills?: number;
  softSkills?: number;
  /** Raises every skill (core attributes and all tech skills) to this floor. */
  allSkillsFloor?: number;
  specializations?: Record<string, number>;
  languages?: Record<string, number>;
  startAgeWeeks?: number;
  energyRecoveryDelta?: number;
  focusMaxDelta?: number;
  /** Highest Course difficulty tier that starts unlocked in every tech. */
  freeCourseTier?: number;
  /** Perk Drafts available at Week 0. */
  freePerkDrafts?: number;
  upkeeps?: readonly TimedUpkeep[];
}

export const BACKGROUNDS: readonly BackgroundDefinition[] = [
  { id: "self-taught", defaultUnlocked: true },
  {
    id: "student-hustler",
    defaultUnlocked: true,
    startMoney: 150,
    learningSkills: 16,
    freeCourseTier: 2,
  },
  {
    id: "bootcamp-grad",
    defaultUnlocked: false,
    unlockAchievementId: "converted",
    startMoney: 100,
    specializations: { frontEnd: 25 },
    languages: { html: 20, css: 20, javaScript: 20 },
    upkeeps: [{ id: "student-loan", amount: 25, weeksLeft: 52 }],
  },
  {
    id: "cs-graduate",
    defaultUnlocked: false,
    unlockAchievementId: "scholar",
    startMoney: 0,
    programmingSkills: 20,
    specializations: { backEnd: 20 },
    languages: { sql: 18, java: 18, python: 18 },
    upkeeps: [{ id: "student-loan", amount: 40, weeksLeft: 78 }],
  },
  {
    id: "career-switcher",
    defaultUnlocked: false,
    unlockAchievementId: "leadByExample",
    softSkills: 30,
    startMoney: 2000,
    startAgeWeeks: 28 * WEEKS_PER_YEAR,
    energyRecoveryDelta: -3,
  },
  {
    id: "prodigy",
    defaultUnlocked: false,
    unlockAchievementId: "hatTrick",
    allSkillsFloor: 15,
    freePerkDrafts: 1,
    focusMaxDelta: -20,
  },
];

export function getBackgroundDefinition(
  id: string | undefined,
): BackgroundDefinition {
  return (
    BACKGROUNDS.find((background) => background.id === id) ?? BACKGROUNDS[0]
  );
}

export function isBackgroundUnlocked(
  id: string,
  unlockedBackgrounds: readonly string[],
): boolean {
  const def = BACKGROUNDS.find((background) => background.id === id);
  if (!def) return false;
  return def.defaultUnlocked || unlockedBackgrounds.includes(id);
}

function raiseTo(value: number, floor: number): number {
  return Math.max(value, floor);
}

function mapValues(
  record: Record<string, number>,
  fn: (value: number) => number,
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, fn(value)]),
  );
}

/** Returns the Player with the Background's start changes applied. */
export function applyBackgroundToPlayer(
  player: Player,
  backgroundId: string | undefined,
): Player {
  const def = getBackgroundDefinition(backgroundId);
  const floor = def.allSkillsFloor;
  const floorFn = (value: number) =>
    floor === undefined ? value : raiseTo(value, floor);

  const focusMax = player.focusMax + (def.focusMaxDelta ?? 0);

  return {
    ...player,
    money: def.startMoney ?? player.money,
    age: def.startAgeWeeks ?? player.age,
    learningSkills: def.learningSkills ?? floorFn(player.learningSkills),
    programmingSkills:
      def.programmingSkills ?? floorFn(player.programmingSkills),
    softSkills: def.softSkills ?? floorFn(player.softSkills),
    energyRecovery: player.energyRecovery + (def.energyRecoveryDelta ?? 0),
    focusMax,
    currentFocus: Math.min(player.currentFocus, focusMax),
    pendingUpgrades: player.pendingUpgrades + (def.freePerkDrafts ?? 0),
    skills: {
      specializations: {
        ...mapValues(player.skills.specializations, floorFn),
        ...def.specializations,
      },
      languages: {
        ...mapValues(player.skills.languages, floorFn),
        ...def.languages,
      },
      frameworks: mapValues(player.skills.frameworks, floorFn),
    },
  };
}

export function getBackgroundTimedUpkeeps(
  backgroundId: string | undefined,
): TimedUpkeep[] {
  return (getBackgroundDefinition(backgroundId).upkeeps ?? []).map((upkeep) => ({
    ...upkeep,
  }));
}

/** Highest Course tier the Background starts with unlocked (1 = none). */
export function getFreeCourseTier(backgroundId: string | undefined): number {
  return getBackgroundDefinition(backgroundId).freeCourseTier ?? 1;
}

export interface ChallengeModifierDefinition {
  id: string;
  defaultUnlocked: boolean;
  /** Achievement id that rewards this Modifier (for the locked hint). */
  unlockAchievementId?: string;
  /** Points added to the run's career score. */
  scoreBonus: number;
}

export const CHALLENGE_MODIFIERS: readonly ChallengeModifierDefinition[] = [
  { id: "inflation", defaultUnlocked: true, scoreBonus: 6 },
  {
    id: "recession",
    defaultUnlocked: false,
    unlockAchievementId: "backFromTheBrink",
    scoreBonus: 8,
  },
  {
    id: "crunch-culture",
    defaultUnlocked: false,
    unlockAchievementId: "zen",
    scoreBonus: 8,
  },
  {
    id: "no-safety-net",
    defaultUnlocked: false,
    unlockAchievementId: "survivor",
    scoreBonus: 10,
  },
];

export function isModifierUnlocked(
  id: string,
  unlockedModifiers: readonly string[],
): boolean {
  const def = CHALLENGE_MODIFIERS.find((modifier) => modifier.id === id);
  if (!def) return false;
  return def.defaultUnlocked || unlockedModifiers.includes(id);
}

export const RECESSION_HIRE_CHANCE_PENALTY_POINTS = 15;
export const RECESSION_JOB_SEARCH_RESULTS_PENALTY = 1;
export const CRUNCH_CULTURE_STRESS_MULTIPLIER = 1.3;
export const INFLATION_STEP_WEEKS = 13;
export const INFLATION_STEP_AMOUNT = 2;
export const NO_SAFETY_NET_GRACE_WEEKS = 1;
export const NO_SAFETY_NET_FLOOR = -300;

export interface RunModifierEffects {
  /** Percentage points subtracted from every hire chance. */
  hireChancePenaltyPoints: number;
  /** Job search results removed from each search. */
  jobSearchResultsPenalty: number;
  /** Multiplier applied to Job Focus stress. */
  jobFocusStressMultiplier: number;
  /** Extra living expenses per week, given the week being charged. */
  livingExpensesSurcharge: (week: number) => number;
  /** Consecutive Weeks in debt that trigger Bankruptcy (null = default). */
  bankruptcyGraceWeeks: number | null;
  /** Money floor below which the run ends (null = default). */
  insolvencyFloor: number | null;
  /** Total score bonus from active Modifiers. */
  scoreBonus: number;
}

type ModifierSource =
  | readonly string[]
  | { activeModifiers?: readonly string[] }
  | null
  | undefined;

/** Read helper: what the active Challenge Modifiers do to the engine. */
export function runModifiers(source: ModifierSource): RunModifierEffects {
  const ids: readonly string[] = Array.isArray(source)
    ? source
    : ((source as { activeModifiers?: readonly string[] } | null | undefined)
        ?.activeModifiers ?? []);
  const has = (id: string) => ids.includes(id);

  const scoreBonus = CHALLENGE_MODIFIERS.reduce(
    (sum, def) => (has(def.id) ? sum + def.scoreBonus : sum),
    0,
  );

  return {
    hireChancePenaltyPoints: has("recession")
      ? RECESSION_HIRE_CHANCE_PENALTY_POINTS
      : 0,
    jobSearchResultsPenalty: has("recession")
      ? RECESSION_JOB_SEARCH_RESULTS_PENALTY
      : 0,
    jobFocusStressMultiplier: has("crunch-culture")
      ? CRUNCH_CULTURE_STRESS_MULTIPLIER
      : 1,
    livingExpensesSurcharge: (week: number) =>
      has("inflation")
        ? Math.floor(Math.max(0, week) / INFLATION_STEP_WEEKS) *
          INFLATION_STEP_AMOUNT
        : 0,
    bankruptcyGraceWeeks: has("no-safety-net") ? NO_SAFETY_NET_GRACE_WEEKS : null,
    insolvencyFloor: has("no-safety-net") ? NO_SAFETY_NET_FLOOR : null,
    scoreBonus,
  };
}

export function sumTimedUpkeeps(
  upkeeps: readonly TimedUpkeep[] | undefined,
): number {
  return (upkeeps ?? []).reduce(
    (sum, upkeep) => (upkeep.weeksLeft > 0 ? sum + upkeep.amount : sum),
    0,
  );
}

/** Counts one Week off every timed upkeep and drops the ones that ended. */
export function tickTimedUpkeeps(
  upkeeps: readonly TimedUpkeep[] | undefined,
): TimedUpkeep[] {
  return (upkeeps ?? [])
    .map((upkeep) => ({ ...upkeep, weeksLeft: upkeep.weeksLeft - 1 }))
    .filter((upkeep) => upkeep.weeksLeft > 0);
}
