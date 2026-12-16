import type {
  AchievementsState,
  MinigameGrade,
  MinigameStats,
} from "../interfaces/Persistence";
import type { CareerRunState } from "../initialRun";
import { workOnJobTask, type WorkOnJobTaskResult } from "../jobEngine";
import {
  workOnCourseFinalProject,
  type WorkOnFinalProjectResult,
} from "../courseEngine";
import {
  getFinalProjectSessionProgress,
  getJobTaskSessionProgress,
} from "../workSessions";
import { getEffectiveWorkEnergyCost } from "../perks";
import { addExpToPlayer } from "../playerExpFunctions";
import { clampStatValue } from "../playerStatsFunctions";

/**
 * Focused Session engine (GDD 03, ADR-0005). Pure: a minigame only reports a
 * normalized `performance` in [0, 1]; everything else (grade, bonus progress,
 * Focus cost, streak, stats) is decided here. Results reach the run only through
 * the `bonusProgress` seam of `workOnJobTask` / `workOnCourseFinalProject`.
 */

export type MinigameContext = "jobTask" | "finalProject";

export const GRADES: readonly MinigameGrade[] = ["S", "A", "B", "C", "F"];

/** Minimum performance for each grade, best first. */
export const GRADE_THRESHOLDS: Readonly<Record<MinigameGrade, number>> = {
  S: 0.9,
  A: 0.75,
  B: 0.55,
  C: 0.35,
  F: 0,
};

/** Bonus progress as a multiple of the base session progress. */
export const GRADE_BONUS_MULTIPLIER: Readonly<Record<MinigameGrade, number>> = {
  S: 1.5,
  A: 1,
  B: 0.5,
  C: 0.2,
  F: 0,
};

/** Grade values used by the Scorecard's mastery average (GDD 01). */
export const GRADE_VALUE: Readonly<Record<MinigameGrade, number>> = {
  S: 1,
  A: 0.8,
  B: 0.6,
  C: 0.4,
  F: 0,
};

export const FOCUS_COST = 5;
export const FOCUS_FAILURE_PENALTY = 5;
export const STREAK_BONUS_PER_STEP = 0.1;
export const STREAK_BONUS_CAP = 0.5;
export const STREAK_XP_BURST_AT = 5;
export const STREAK_XP_BURST_BASE = 50;
export const STREAK_ACHIEVEMENT_AT = 10;
/** Extended time (assist): +50% duration, grade capped at A. */
export const EXTENDED_TIME_FACTOR = 1.5;
export const EXTENDED_TIME_GRADE_CAP: MinigameGrade = "A";
/** Tap assist (Deploy Mash): holding auto-taps, grade capped at B. */
export const TAP_ASSIST_GRADE_CAP: MinigameGrade = "B";

export interface FocusedSessionAssist {
  extendedTime: boolean;
  /** Effective tap assist: the setting, or Extended time on a tap-mash game. */
  tapAssist: boolean;
}

export const NO_ASSIST: FocusedSessionAssist = {
  extendedTime: false,
  tapAssist: false,
};

export function clampPerformance(performance: number): number {
  if (!Number.isFinite(performance)) return 0;
  return Math.min(1, Math.max(0, performance));
}

export function gradeFromPerformance(performance: number): MinigameGrade {
  const value = clampPerformance(performance);
  for (const grade of GRADES) {
    if (value >= GRADE_THRESHOLDS[grade]) return grade;
  }
  return "F";
}

function gradeRank(grade: MinigameGrade): number {
  return GRADES.indexOf(grade);
}

/** Lowers `grade` to `cap` when it is better than the cap. */
export function capGrade(
  grade: MinigameGrade,
  cap: MinigameGrade | null,
): MinigameGrade {
  if (!cap) return grade;
  return gradeRank(grade) < gradeRank(cap) ? cap : grade;
}

/** The best grade the active assists allow, or null when uncapped. */
export function getAssistGradeCap(
  assist: FocusedSessionAssist,
): MinigameGrade | null {
  const caps: MinigameGrade[] = [];
  if (assist.extendedTime) caps.push(EXTENDED_TIME_GRADE_CAP);
  if (assist.tapAssist) caps.push(TAP_ASSIST_GRADE_CAP);
  if (caps.length === 0) return null;
  return caps.reduce((worst, grade) =>
    gradeRank(grade) > gradeRank(worst) ? grade : worst,
  );
}

export function gradePerformance(
  performance: number,
  assist: FocusedSessionAssist = NO_ASSIST,
): MinigameGrade {
  return capGrade(gradeFromPerformance(performance), getAssistGradeCap(assist));
}

export function getStreakBonus(streak: number): number {
  return Math.min(
    STREAK_BONUS_CAP,
    Math.max(0, Math.floor(streak)) * STREAK_BONUS_PER_STEP,
  );
}

/** Heat tier of the streak chip: 0 none, then 1-3 at streak 3, 5 and 10. */
export function getStreakHeatTier(streak: number): 0 | 1 | 2 | 3 {
  if (streak >= STREAK_ACHIEVEMENT_AT) return 3;
  if (streak >= STREAK_XP_BURST_AT) return 2;
  if (streak >= 3) return 1;
  return 0;
}

export interface BonusProgressInput {
  baseProgress: number;
  grade: MinigameGrade;
  /** Streak entering the round (before this grade is applied). */
  streak: number;
  payoffMultiplier?: number;
}

/**
 * Bonus progress for the `bonusProgress` seam, in whole progress points.
 * bonus = base x grade multiplier x (1 + streak bonus) x payoff multiplier.
 */
export function calculateBonusProgress(input: BonusProgressInput): number {
  const gradeBonus = GRADE_BONUS_MULTIPLIER[input.grade];
  if (gradeBonus <= 0) return 0;
  const raw =
    Math.max(0, input.baseProgress) *
    gradeBonus *
    (1 + getStreakBonus(input.streak)) *
    Math.max(0, input.payoffMultiplier ?? 1);
  return Math.round(raw);
}

/** Focus the round costs when it is played (charged at the result). */
export function getFocusCost(grade: MinigameGrade): number {
  return FOCUS_COST + (grade === "F" ? FOCUS_FAILURE_PENALTY : 0);
}

export type StreakMilestone = "xpBurst" | "achievement";

export interface StreakUpdate {
  streak: number;
  bestStreak: number;
  /** True when the grade is B or better. */
  continued: boolean;
  /** True when a non-zero streak was lost. */
  reset: boolean;
  milestones: StreakMilestone[];
}

export function isStreakGrade(grade: MinigameGrade): boolean {
  return grade === "S" || grade === "A" || grade === "B";
}

export function updateStreak(
  streak: number,
  bestStreak: number,
  grade: MinigameGrade,
): StreakUpdate {
  if (!isStreakGrade(grade)) {
    return {
      streak: 0,
      bestStreak,
      continued: false,
      reset: streak > 0,
      milestones: [],
    };
  }
  const next = streak + 1;
  const milestones: StreakMilestone[] = [];
  if (next === STREAK_XP_BURST_AT) milestones.push("xpBurst");
  if (next === STREAK_ACHIEVEMENT_AT) milestones.push("achievement");
  return {
    streak: next,
    bestStreak: Math.max(bestStreak, next),
    continued: true,
    reset: false,
    milestones,
  };
}

export function getStreakXpBurst(tier: number): number {
  return STREAK_XP_BURST_BASE * Math.max(1, Math.floor(tier));
}

export function recordMinigameStats(
  stats: MinigameStats,
  grade: MinigameGrade,
  bestStreak: number,
): MinigameStats {
  return {
    rounds: stats.rounds + 1,
    grades: { ...stats.grades, [grade]: stats.grades[grade] + 1 },
    bestStreak: Math.max(stats.bestStreak, bestStreak),
  };
}

/** Per-minigame best, kept as a whole-number score in [0, 100]. */
export function recordMinigameBest(
  bests: Record<string, number>,
  key: string,
  performance: number,
): Record<string, number> {
  const score = Math.round(clampPerformance(performance) * 100);
  if ((bests[key] ?? 0) >= score) return bests;
  return { ...bests, [key]: score };
}

export function scaleDuration(
  baseDurationMs: number,
  assist: FocusedSessionAssist,
): number {
  return assist.extendedTime
    ? Math.round(baseDurationMs * EXTENDED_TIME_FACTOR)
    : baseDurationMs;
}

// ---------------------------------------------------------------------------
// Availability (disabled-with-reason)
// ---------------------------------------------------------------------------

export type FocusedSessionBlockReason =
  | "minigamesOff"
  | "notEnoughEnergy"
  | "notEnoughFocus"
  | "nothingToWorkOn";

export interface FocusedSessionAvailability {
  available: boolean;
  /** Set when unavailable. */
  reason?: FocusedSessionBlockReason;
  energyCost: number;
  focusCost: number;
}

type FocusedSessionRunSlice = Pick<
  CareerRunState,
  | "player"
  | "currentJob"
  | "currentJobTask"
  | "currentCourse"
  | "currentCourseFinalProject"
>;

function getContextEnergyCost(
  state: FocusedSessionRunSlice,
  context: MinigameContext,
): number | null {
  if (context === "jobTask") {
    if (!state.currentJob || !state.currentJobTask) return null;
    return getEffectiveWorkEnergyCost(
      state.player,
      state.currentJobTask.costPerProgress,
    );
  }
  if (!state.currentCourse || !state.currentCourseFinalProject) return null;
  return getEffectiveWorkEnergyCost(
    state.player,
    Math.max(0, state.currentCourse.statImpact.energy),
  );
}

export function getFocusedSessionAvailability(
  state: FocusedSessionRunSlice,
  context: MinigameContext,
  minigamesEnabled: boolean,
): FocusedSessionAvailability {
  const energyCost = getContextEnergyCost(state, context);
  if (energyCost === null) {
    return {
      available: false,
      reason: "nothingToWorkOn",
      energyCost: 0,
      focusCost: FOCUS_COST,
    };
  }
  const base = { energyCost, focusCost: FOCUS_COST };
  if (!minigamesEnabled) {
    return { ...base, available: false, reason: "minigamesOff" };
  }
  if (state.player.currentEnergy < energyCost) {
    return { ...base, available: false, reason: "notEnoughEnergy" };
  }
  if (state.player.currentFocus < FOCUS_COST) {
    return { ...base, available: false, reason: "notEnoughFocus" };
  }
  return { ...base, available: true };
}

/** Base progress one session of this context grants right now. */
export function getContextBaseProgress(
  state: FocusedSessionRunSlice,
  context: MinigameContext,
): number {
  if (context === "jobTask") {
    if (!state.currentJob) return 0;
    return getJobTaskSessionProgress(state.player, state.currentJob);
  }
  if (!state.currentCourse) return 0;
  return getFinalProjectSessionProgress(state.player, state.currentCourse);
}

/** Tier used by the streak XP burst: task difficulty or course difficulty (1-3+). */
export function getContextTier(
  state: FocusedSessionRunSlice,
  context: MinigameContext,
): number {
  const difficulty =
    context === "jobTask"
      ? state.currentJobTask?.difficulty
      : state.currentCourseFinalProject?.difficulty;
  return Math.max(1, Math.floor(difficulty ?? 1));
}

// ---------------------------------------------------------------------------
// The transition
// ---------------------------------------------------------------------------

export interface FocusedSessionInput {
  context: MinigameContext;
  /** Variant id when a variant was drawn; bests are kept per variant. */
  minigameId: string;
  variantId?: string | null;
  /** Optional mode suffix for per-mode best scores (e.g. "type" or "tap"). */
  modeKey?: string | null;
  /** Optional cross-run achievement counter increments to record in meta state. */
  counters?: Readonly<Record<string, number>>;
  /** Round difficulty or tier; S grades are counted per difficulty for achievements. */
  difficulty?: number;
  performance: number;
  assist?: FocusedSessionAssist;
  payoffMultiplier?: number;
}

export type FocusedSessionState = CareerRunState & {
  minigameBests: Record<string, number>;
  achievements?: AchievementsState;
};

export type FocusedSessionError =
  | "nothingToWorkOn"
  | "notEnoughEnergy"
  | "notEnoughFocus";

export interface FocusedSessionSummary {
  grade: MinigameGrade;
  performance: number;
  /** Base progress points of one session (before bonus and crits). */
  baseProgress: number;
  bonusProgress: number;
  progressAdded: number;
  progressBefore: number;
  progressAfter: number;
  requiredProgress: number;
  energySpent: number;
  focusSpent: number;
  wasCritical: boolean;
  isCompleted: boolean;
  streakBefore: number;
  streakAfter: number;
  streakBonusPercent: number;
  streakReset: boolean;
  bestStreak: number;
  milestones: StreakMilestone[];
  xpBurst: number;
  isNewBest: boolean;
}

export type FocusedSessionResult<T> =
  | { ok: true; state: T; summary: FocusedSessionSummary }
  | { ok: false; error: FocusedSessionError };

/**
 * Applies one finished round: the base session plus graded bonus progress goes
 * through the engine's work function, then Focus, Focus Streak, run stats and
 * the per-minigame best are updated. Cost is charged at the result so a reload
 * mid-round never loses Energy or Focus.
 */
export function resolveFocusedSession<T extends FocusedSessionState>(
  state: T,
  input: FocusedSessionInput,
  rng: () => number = Math.random,
): FocusedSessionResult<T> {
  const availability = getFocusedSessionAvailability(
    state,
    input.context,
    true,
  );
  if (!availability.available) {
    return {
      ok: false,
      error:
        availability.reason === "notEnoughEnergy" ||
        availability.reason === "notEnoughFocus"
          ? availability.reason
          : "nothingToWorkOn",
    };
  }

  const performance = clampPerformance(input.performance);
  const grade = gradePerformance(performance, input.assist ?? NO_ASSIST);
  const baseProgress = getContextBaseProgress(state, input.context);
  const streakBefore = state.focusStreak;
  const bonusProgress = calculateBonusProgress({
    baseProgress,
    grade,
    streak: streakBefore,
    payoffMultiplier: input.payoffMultiplier,
  });

  const progressBefore =
    input.context === "jobTask"
      ? (state.currentJobTask?.currentProgress ?? 0)
      : (state.currentCourseFinalProject?.currentProgress ?? 0);
  const requiredProgress =
    input.context === "jobTask"
      ? (state.currentJobTask?.requiredProgress ?? 0)
      : (state.currentCourseFinalProject?.requiredProgress ?? 0);

  const work:
    | WorkOnJobTaskResult<T>
    | WorkOnFinalProjectResult<T> =
    input.context === "jobTask"
      ? workOnJobTask(state, bonusProgress, rng)
      : workOnCourseFinalProject(state, bonusProgress, rng);
  if (!work.ok) {
    return { ok: false, error: "nothingToWorkOn" };
  }

  const streak = updateStreak(
    streakBefore,
    state.minigameStats.bestStreak,
    grade,
  );
  const tier = getContextTier(state, input.context);
  const xpBurst = streak.milestones.includes("xpBurst")
    ? getStreakXpBurst(tier)
    : 0;

  const focusSpent = Math.min(state.player.currentFocus, getFocusCost(grade));
  let player = work.state.player;
  player = {
    ...player,
    currentFocus: clampStatValue(
      player.currentFocus - focusSpent,
      player.focusMax,
    ),
  };
  if (xpBurst > 0) {
    player = { ...player, ...addExpToPlayer(player, xpBurst) };
  }

  const baseBestKey = input.variantId ?? input.minigameId;
  const bestKey = input.modeKey ? `${baseBestKey}:${input.modeKey}` : baseBestKey;
  const bests = recordMinigameBest(state.minigameBests, bestKey, performance);

  let nextAchievements = state.achievements;
  const roundCounters: Record<string, number> = { ...input.counters };
  if (grade === "S") {
    const gradeKey = `gradeS:${input.minigameId}`;
    roundCounters[gradeKey] = 1;
    if (input.difficulty !== undefined) {
      roundCounters[`${gradeKey}:d${input.difficulty}`] = 1;
    }
  }
  if (state.achievements) {
    const mergedCounters = { ...state.achievements.counters };
    let changed = false;
    for (const [key, delta] of Object.entries(roundCounters)) {
      if (Number.isFinite(delta) && delta > 0) {
        mergedCounters[key] = (mergedCounters[key] ?? 0) + Math.floor(delta);
        changed = true;
      }
    }
    if (changed) {
      nextAchievements = {
        ...state.achievements,
        counters: mergedCounters,
      };
    }
  }

  const nextState: T = {
    ...work.state,
    player,
    focusStreak: streak.streak,
    minigameStats: recordMinigameStats(
      state.minigameStats,
      grade,
      streak.bestStreak,
    ),
    minigameBests: bests,
    ...(nextAchievements !== state.achievements
      ? { achievements: nextAchievements }
      : {}),
  };

  return {
    ok: true,
    state: nextState,
    summary: {
      grade,
      performance,
      baseProgress,
      bonusProgress,
      progressAdded: work.progressAdded,
      progressBefore,
      progressAfter: progressBefore + work.progressAdded,
      requiredProgress,
      energySpent: work.energySpent,
      focusSpent,
      wasCritical: work.wasCritical,
      isCompleted: work.isCompleted,
      streakBefore,
      streakAfter: streak.streak,
      streakBonusPercent: Math.round(getStreakBonus(streakBefore) * 100),
      streakReset: streak.reset,
      bestStreak: streak.bestStreak,
      milestones: streak.milestones,
      xpBurst,
      isNewBest: bests !== state.minigameBests,
    },
  };
}
