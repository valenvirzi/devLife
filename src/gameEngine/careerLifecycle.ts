import {
  DEFAULT_CAREER_GOAL_ID,
  resetCareerRunState,
  type CareerRunState,
  type PersistedGameState,
} from "./initialRun";
import type {
  CareerGoalDefinition,
  CareerGoalId,
  CareerGoalProgress,
} from "./interfaces/CareerGoal";
import type {
  CareerGrade,
  CareerOutcome,
  CareerScorecard,
} from "./interfaces/CareerScorecard";
import type { PassiveItem } from "./interfaces/Item";
import type { Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";
import {
  DEFAULT_BACKGROUND_ID,
  isBackgroundUnlocked,
  isModifierUnlocked,
  runModifiers,
} from "./runSetup";
import { ALL_ITEMS } from "./itemsGeneration";
import { appendRunLogEntries } from "./runLog";
import { getItemResaleValue } from "./shopEngine";

export const CAREER_HORIZON_WEEKS = 520;
export const BURNOUT_ZERO_FOCUS_LIMIT = 2;
export const BANKRUPTCY_DEBT_WEEKS_LIMIT = 3;
export const BANKRUPTCY_INSOLVENCY_FLOOR = -1000;
export const FINANCIAL_FREEDOM_TARGET_MONEY = 95000;
export const POLYGLOT_TARGET_SKILL = 95;

export const SENIORITY_RANK_ORDER: readonly string[] = [
  "Unemployed",
  "Intern",
  "Trainee",
  "Junior",
  "Mid-Level",
  "Senior",
  "Lead",
];

export const CAREER_GOALS: readonly CareerGoalDefinition[] = [
  {
    id: "climb_to_lead",
    titleKey: "career:goals.climb_to_lead.title",
    descriptionKey: "career:goals.climb_to_lead.description",
    targetSummaryKey: "career:goals.climb_to_lead.target",
    targetValue: SENIORITY_RANK_ORDER.length - 1,
  },
  {
    id: "financial_freedom",
    titleKey: "career:goals.financial_freedom.title",
    descriptionKey: "career:goals.financial_freedom.description",
    targetSummaryKey: "career:goals.financial_freedom.target",
    targetValue: FINANCIAL_FREEDOM_TARGET_MONEY,
  },
  {
    id: "full_stack_polyglot",
    titleKey: "career:goals.full_stack_polyglot.title",
    descriptionKey: "career:goals.full_stack_polyglot.description",
    targetSummaryKey: "career:goals.full_stack_polyglot.target",
    targetValue: POLYGLOT_TARGET_SKILL,
  },
];

export function getCareerGoalById(goalId: CareerGoalId): CareerGoalDefinition {
  return (
    CAREER_GOALS.find((goal) => goal.id === goalId) ??
    CAREER_GOALS.find((goal) => goal.id === DEFAULT_CAREER_GOAL_ID)!
  );
}

export function getSeniorityRank(seniority: string): number {
  const normalizedSeniority =
    seniority === "intern"
      ? "Intern"
      : seniority === "trainee"
        ? "Trainee"
        : seniority === "jr"
          ? "Junior"
          : seniority === "mid"
            ? "Mid-Level"
            : seniority === "senior"
              ? "Senior"
              : seniority === "lead"
                ? "Lead"
                : seniority;
  const index = SENIORITY_RANK_ORDER.indexOf(normalizedSeniority);
  return index >= 0 ? index : 0;
}

export function getHigherSeniority(
  currentPeak: string,
  candidate?: string | null,
): string {
  if (!candidate) return currentPeak;
  if (getSeniorityRank(candidate) <= getSeniorityRank(currentPeak)) {
    return currentPeak;
  }
  const displayNames: Record<string, string> = {
    intern: "Intern",
    trainee: "Trainee",
    jr: "Junior",
    mid: "Mid-Level",
    senior: "Senior",
    lead: "Lead",
  };
  return displayNames[candidate] ?? candidate;
}

export function updateRunPeakMetrics<T extends CareerRunState>(
  state: T,
  job?: Job | null,
): T {
  const candidateJob = job !== undefined ? job : state.currentJob;
  if (!candidateJob) return state;

  const nextPeakSeniority = getHigherSeniority(
    state.peakSeniority,
    candidateJob.seniorityLevel,
  );
  const nextPeakSalary = Math.max(state.peakSalary, candidateJob.salary);

  if (
    nextPeakSeniority === state.peakSeniority &&
    nextPeakSalary === state.peakSalary
  ) {
    return state;
  }

  return {
    ...state,
    peakSeniority: nextPeakSeniority,
    peakSalary: nextPeakSalary,
  };
}

export function startNewCareer<T extends PersistedGameState>(
  state: T,
  options: {
    playerName: string;
    careerGoalId: CareerGoalId;
    backgroundId?: string;
    activeModifiers?: string[];
  },
): T {
  // Locked or unknown options fall back instead of leaking into the run.
  const backgroundId =
    options.backgroundId &&
    isBackgroundUnlocked(options.backgroundId, state.unlockedBackgrounds)
      ? options.backgroundId
      : DEFAULT_BACKGROUND_ID;
  const activeModifiers = Array.from(new Set(options.activeModifiers ?? [])).filter(
    (id) => isModifierUnlocked(id, state.unlockedModifiers),
  );
  const fresh = resetCareerRunState(state, {
    playerName: options.playerName,
    careerGoalId: options.careerGoalId,
    backgroundId,
    activeModifiers,
    startImmediately: true,
  });

  return {
    ...state,
    ...fresh,
  };
}

export function enterCareerSetup<T extends PersistedGameState>(state: T): T {
  const fresh = resetCareerRunState(state, {
    startImmediately: false,
  });

  return {
    ...state,
    ...fresh,
  };
}

export function evaluateCareerGoalProgress(
  state: CareerRunState,
): CareerGoalProgress {
  const goalId = state.careerGoalId;

  if (goalId === "climb_to_lead") {
    const currentSeniority = state.currentJob?.seniorityLevel ?? "Unemployed";
    const currentRank = getSeniorityRank(currentSeniority);
    const targetRank = SENIORITY_RANK_ORDER.length - 1;
    const isAchieved = getSeniorityRank(currentSeniority) === SENIORITY_RANK_ORDER.length - 1;
    const progressPercent = Math.min(
      100,
      Math.round((currentRank / targetRank) * 100),
    );

    return {
      goalId,
      isAchieved,
      progressPercent,
      currentValue: currentRank,
      targetValue: targetRank,
      currentSeniority,
    };
  }

  if (goalId === "financial_freedom") {
    const currentMoney = state.player.money;
    const isAchieved = currentMoney >= FINANCIAL_FREEDOM_TARGET_MONEY;
    const clampedMoney = Math.max(0, currentMoney);
    const progressPercent = Math.min(
      100,
      Math.round((clampedMoney / FINANCIAL_FREEDOM_TARGET_MONEY) * 100),
    );

    return {
      goalId,
      isAchieved,
      progressPercent,
      currentValue: currentMoney,
      targetValue: FINANCIAL_FREEDOM_TARGET_MONEY,
    };
  }

  // full_stack_polyglot
  const frontEndSkill = state.player.skills.specializations.frontEnd ?? 0;
  const backEndSkill = state.player.skills.specializations.backEnd ?? 0;
  const isAchieved =
    frontEndSkill >= POLYGLOT_TARGET_SKILL &&
    backEndSkill >= POLYGLOT_TARGET_SKILL;
  const cappedFrontEnd = Math.min(POLYGLOT_TARGET_SKILL, Math.max(0, frontEndSkill));
  const cappedBackEnd = Math.min(POLYGLOT_TARGET_SKILL, Math.max(0, backEndSkill));
  const progressPercent = Math.min(
    100,
    Math.round(((cappedFrontEnd + cappedBackEnd) / (POLYGLOT_TARGET_SKILL * 2)) * 100),
  );

  return {
    goalId,
    isAchieved,
    progressPercent,
    currentValue: Math.min(frontEndSkill, backEndSkill),
    targetValue: POLYGLOT_TARGET_SKILL,
    frontEndSkill,
    backEndSkill,
  };
}

export function isCareerGoalAchieved(state: CareerRunState): boolean {
  return evaluateCareerGoalProgress(state).isAchieved;
}

const SENIORITY_GRADE_POINTS: Readonly<Record<string, number>> = {
  Unemployed: 0,
  Intern: 4,
  Trainee: 8,
  Junior: 14,
  "Mid-Level": 20,
  Senior: 25,
  Lead: 30,
};


const GRADE_RANK: Readonly<Record<CareerGrade, number>> = {
  D: 1,
  C: 2,
  B: 3,
  A: 4,
  S: 5,
};

export const GRADE_S_MIN = 114;
export const GRADE_A_MIN = 94;
export const GRADE_B_MIN = 62;
export const GRADE_C_MIN = 35;

/** Tempo bonus (GDD 01): full points up to this Week, fading linearly to 0. */
export const TEMPO_BONUS_MAX_POINTS = 10;
export const TEMPO_BONUS_FULL_UNTIL_WEEK = 150;
export const TEMPO_BONUS_ZERO_AT_WEEK = 300;

/** Minigame mastery (GDD 01): needs enough rounds and an average grade of A+. */
export const MINIGAME_MASTERY_MAX_POINTS = 5;
export const MINIGAME_MASTERY_MIN_ROUNDS = 10;

/** Score needed for each grade, best first. Tuned with the simulator (C4). */
export const GRADE_THRESHOLDS: readonly { grade: CareerGrade; min: number }[] = [
  { grade: "S", min: GRADE_S_MIN },
  { grade: "A", min: GRADE_A_MIN },
  { grade: "B", min: GRADE_B_MIN },
  { grade: "C", min: GRADE_C_MIN },
];

/** Summary of Focused Session play; absent until minigames ship (#34+). */
export interface MinigameMasteryInput {
  rounds: number;
  /** Average grade as a 0–1 value: S = 1, A = 0.75, B = 0.5, C = 0.25, F = 0. */
  averageGradeValue: number;
}

export const MINIGAME_MASTERY_MIN_AVERAGE_VALUE = 0.75;

/** Linear fade from 10 at Week 150 to 0 at Week 300; goal victories only. */
export function calculateTempoBonus(
  outcome: CareerOutcome,
  weeksPlayed: number,
): number {
  if (outcome !== "goal_achieved") return 0;
  if (weeksPlayed <= TEMPO_BONUS_FULL_UNTIL_WEEK) return TEMPO_BONUS_MAX_POINTS;
  if (weeksPlayed >= TEMPO_BONUS_ZERO_AT_WEEK) return 0;
  const span = TEMPO_BONUS_ZERO_AT_WEEK - TEMPO_BONUS_FULL_UNTIL_WEEK;
  return Math.round(
    TEMPO_BONUS_MAX_POINTS * ((TEMPO_BONUS_ZERO_AT_WEEK - weeksPlayed) / span),
  );
}

/** Skipping minigames never costs score: no input or too few rounds is 0. */
export function calculateMinigameMasteryBonus(
  mastery?: MinigameMasteryInput | null,
): number {
  if (!mastery || mastery.rounds < MINIGAME_MASTERY_MIN_ROUNDS) return 0;
  return mastery.averageGradeValue >= MINIGAME_MASTERY_MIN_AVERAGE_VALUE
    ? MINIGAME_MASTERY_MAX_POINTS
    : 0;
}

export function gradeForScore(score: number): CareerGrade {
  return GRADE_THRESHOLDS.find((entry) => score >= entry.min)?.grade ?? "D";
}

export interface CareerGradeBreakdown {
  grade: CareerGrade;
  score: number;
}

export interface BuildScorecardOptions {
  id?: string;
  completedAt?: string;
  itemsCatalog?: readonly PassiveItem[];
}

export type ContinueEndlessErrorCode = "cannotContinueEndless";

export type ContinueEndlessResult<T extends CareerRunState = CareerRunState> =
  | { ok: true; state: T }
  | { ok: false; error: ContinueEndlessErrorCode };

export interface CareerHistorySummary {
  totalRuns: number;
  victories: number;
  bestGrade: CareerGrade | null;
  bestRun: CareerScorecard | null;
  highestNetWorth: number;
  longestRunWeeks: number;
}

function getPlayerAcquiredPerks(player: Player): string[] {
  return Array.isArray(player.acquiredPerks) ? [...player.acquiredPerks] : [];
}

export function calculateNetWorth(
  state: CareerRunState,
  itemsCatalog: readonly PassiveItem[] = ALL_ITEMS,
): number {
  const catalogById = new Map(itemsCatalog.map((item) => [item.id, item]));
  let assetsResaleValue = 0;

  for (const itemId of state.player.ownedPassiveItemsIds) {
    const item = catalogById.get(itemId);
    if (item) {
      assetsResaleValue += getItemResaleValue(item);
    }
  }

  return state.player.money + assetsResaleValue;
}

export function calculateCareerGrade(
  state: CareerRunState,
  outcome: CareerOutcome,
  itemsCatalog: readonly PassiveItem[] = ALL_ITEMS,
  mastery?: MinigameMasteryInput | null,
): CareerGradeBreakdown {
  const peakSeniority = getHigherSeniority(
    state.peakSeniority,
    state.currentJob?.seniorityLevel,
  );
  const seniorityPoints = SENIORITY_GRADE_POINTS[peakSeniority] ?? 0;

  const netWorth = calculateNetWorth(state, itemsCatalog);
  const netWorthPoints = Math.min(
    25,
    Math.floor((Math.max(0, netWorth) / FINANCIAL_FREEDOM_TARGET_MONEY) * 25),
  );

  const levelPoints = Math.min(10, Math.max(0, state.player.level - 1));
  const specs = Object.values(state.player.skills.specializations);
  const topSpec = specs.length > 0 ? Math.max(...specs) : 0;
  const avgCoreAttr =
    (state.player.programmingSkills +
      state.player.softSkills +
      state.player.learningSkills) /
    3;
  const skillMasteryPoints = Math.min(
    10,
    Math.round((topSpec + avgCoreAttr) / 20),
  );

  const taskPoints = Math.min(10, Math.floor(state.totalTasksCompleted / 3));
  const coursePoints = Math.min(
    5,
    Math.floor(state.player.completedCoursesIds.length / 2),
  );

  const outcomeBonus =
    outcome === "goal_achieved" ? 15 : outcome === "career_horizon" ? 5 : 0;

  const tempoPoints = calculateTempoBonus(outcome, state.currentWeek);
  const masteryPoints = calculateMinigameMasteryBonus(mastery);

  const score =
    tempoPoints +
    masteryPoints +
    seniorityPoints +
    netWorthPoints +
    levelPoints +
    skillMasteryPoints +
    taskPoints +
    coursePoints +
    outcomeBonus +
    runModifiers(state).scoreBonus;

  let grade = gradeForScore(score);

  // Defeated runs (Burnout or Bankruptcy) cap out at Grade B
  const isDefeat = outcome === "burnout" || outcome === "bankruptcy";
  if (isDefeat && (grade === "S" || grade === "A")) {
    grade = "B";
  }

  return { grade, score };
}

export function buildCareerScorecard(
  state: CareerRunState,
  outcome: CareerOutcome,
  options?: BuildScorecardOptions,
): CareerScorecard {
  const completedAt = options?.completedAt ?? new Date().toISOString();
  const id =
    options?.id ?? `run-${completedAt}-${state.currentWeek}-${outcome}`;
  const peakSeniority = getHigherSeniority(
    state.peakSeniority,
    state.currentJob?.seniorityLevel,
  );
  const peakSalary = Math.max(state.peakSalary, state.currentJob?.salary ?? 0);
  const netWorth = calculateNetWorth(state, options?.itemsCatalog);
  const { grade } = calculateCareerGrade(state, outcome, options?.itemsCatalog);
  const acquiredPerks = getPlayerAcquiredPerks(state.player);
  const activeModifiers = Array.isArray(state.activeModifiers)
    ? [...state.activeModifiers]
    : [];
  const minigameStats = state.minigameStats
    ? {
        rounds: state.minigameStats.rounds,
        grades: { ...state.minigameStats.grades },
        bestStreak: state.minigameStats.bestStreak,
      }
    : undefined;
  const runLog = appendRunLogEntries(state.runLog, []);

  return {
    id,
    playerName: state.player.name,
    completedAt,
    outcome,
    careerGoalId: state.careerGoalId,
    grade,
    weeksPlayed: state.currentWeek,
    peakSeniority,
    peakSalary,
    netWorth,
    highestLevel: state.player.level,
    tasksCompleted: state.totalTasksCompleted,
    coursesCompleted: state.player.completedCoursesIds.length,
    acquiredPerks,
    ...(state.backgroundId ? { backgroundId: state.backgroundId } : {}),
    activeModifiers,
    ...(minigameStats ? { minigameStats } : {}),
    runLog,
  };
}

export function appendScorecardToHistory(
  history: readonly CareerScorecard[],
  scorecard: CareerScorecard,
): CareerScorecard[] {
  if (history.some((entry) => entry.id === scorecard.id)) {
    return [...history];
  }
  return [scorecard, ...history];
}

function isPersistedWithHistory(
  state: CareerRunState,
): state is PersistedGameState {
  return (
    "careerHistory" in state &&
    Array.isArray((state as Partial<PersistedGameState>).careerHistory)
  );
}

export function finalizeCareerRunOutcome<T extends CareerRunState>(
  state: T,
  outcome: CareerOutcome,
  options?: BuildScorecardOptions,
): { state: T; scorecard: CareerScorecard } {
  const withPeaks = updateRunPeakMetrics(state);
  const scorecard = buildCareerScorecard(withPeaks, outcome, options);
  const isDefeat = outcome === "burnout" || outcome === "bankruptcy";

  let nextState: T = {
    ...withPeaks,
    runStatus: isDefeat ? "failed" : "completed",
    activeScorecard: scorecard,
  };

  if (isPersistedWithHistory(nextState) && !nextState.hasRecordedRunScorecard) {
    nextState = {
      ...nextState,
      careerHistory: appendScorecardToHistory(nextState.careerHistory, scorecard),
      hasRecordedRunScorecard: true,
    };
  }

  return { state: nextState, scorecard };
}

export function checkImmediateCareerGoalVictory<T extends CareerRunState>(
  state: T,
  options?: BuildScorecardOptions,
): { state: T; scorecard: CareerScorecard | null } {
  const withPeaks = updateRunPeakMetrics(state);

  if (
    withPeaks.runStatus !== "active" ||
    withPeaks.isEndlessMode ||
    withPeaks.activeScorecard !== null
  ) {
    return { state: withPeaks, scorecard: null };
  }

  if (!isCareerGoalAchieved(withPeaks)) {
    return { state: withPeaks, scorecard: null };
  }

  return finalizeCareerRunOutcome(withPeaks, "goal_achieved", options);
}

export function continueEndlessMode<T extends CareerRunState>(
  state: T,
): ContinueEndlessResult<T> {
  const scorecard = state.activeScorecard;
  const canContinue =
    scorecard !== null &&
    (scorecard.outcome === "goal_achieved" ||
      scorecard.outcome === "career_horizon");

  if (!canContinue) {
    return { ok: false, error: "cannotContinueEndless" };
  }

  return {
    ok: true,
    state: {
      ...state,
      isEndlessMode: true,
      runStatus: "active",
      activeScorecard: null,
    },
  };
}

export function isVictoryOutcome(outcome: CareerOutcome): boolean {
  return outcome === "goal_achieved" || outcome === "career_horizon";
}

export function summarizeCareerHistory(
  history: readonly CareerScorecard[],
): CareerHistorySummary {
  if (history.length === 0) {
    return {
      totalRuns: 0,
      victories: 0,
      bestGrade: null,
      bestRun: null,
      highestNetWorth: 0,
      longestRunWeeks: 0,
    };
  }

  let victories = 0;
  let bestRun: CareerScorecard = history[0];
  let highestNetWorth = history[0].netWorth;
  let longestRunWeeks = history[0].weeksPlayed;

  for (const entry of history) {
    if (isVictoryOutcome(entry.outcome)) {
      victories += 1;
    }
    if (entry.netWorth > highestNetWorth) {
      highestNetWorth = entry.netWorth;
    }
    if (entry.weeksPlayed > longestRunWeeks) {
      longestRunWeeks = entry.weeksPlayed;
    }

    const entryGradeRank = GRADE_RANK[entry.grade];
    const bestGradeRank = GRADE_RANK[bestRun.grade];
    if (
      entryGradeRank > bestGradeRank ||
      (entryGradeRank === bestGradeRank && entry.netWorth > bestRun.netWorth) ||
      (entryGradeRank === bestGradeRank &&
        entry.netWorth === bestRun.netWorth &&
        entry.weeksPlayed > bestRun.weeksPlayed)
    ) {
      bestRun = entry;
    }
  }

  return {
    totalRuns: history.length,
    victories,
    bestGrade: bestRun.grade,
    bestRun,
    highestNetWorth,
    longestRunWeeks,
  };
}

export interface GoalPersonalBest {
  goalId: CareerGoalId;
  bestGrade: CareerGrade;
  fastestWinWeeks: number | null;
  totalRuns: number;
  victories: number;
  bestNetWorth: number;
}

export function getPersonalBestsByGoal(
  history: readonly CareerScorecard[],
): Partial<Record<CareerGoalId, GoalPersonalBest>> {
  const bests: Partial<Record<CareerGoalId, GoalPersonalBest>> = {};

  for (const entry of history) {
    if (!entry.careerGoalId) continue;
    const goalId = entry.careerGoalId;
    const isGoalWin = entry.outcome === "goal_achieved";
    const isWin = isVictoryOutcome(entry.outcome);
    const existing = bests[goalId];

    if (!existing) {
      bests[goalId] = {
        goalId,
        bestGrade: entry.grade,
        fastestWinWeeks: isGoalWin ? entry.weeksPlayed : null,
        totalRuns: 1,
        victories: isWin ? 1 : 0,
        bestNetWorth: entry.netWorth,
      };
      continue;
    }

    const bestGrade =
      GRADE_RANK[entry.grade] > GRADE_RANK[existing.bestGrade]
        ? entry.grade
        : existing.bestGrade;
    const fastestWinWeeks = isGoalWin
      ? existing.fastestWinWeeks === null
        ? entry.weeksPlayed
        : Math.min(existing.fastestWinWeeks, entry.weeksPlayed)
      : existing.fastestWinWeeks;

    bests[goalId] = {
      goalId,
      bestGrade,
      fastestWinWeeks,
      totalRuns: existing.totalRuns + 1,
      victories: existing.victories + (isWin ? 1 : 0),
      bestNetWorth: Math.max(existing.bestNetWorth, entry.netWorth),
    };
  }

  return bests;
}

export type CareerGoalMilestone =
  | { kind: "seniority"; nextSeniority: string }
  | { kind: "money"; amount: number }
  | { kind: "polyglot"; track: "frontEnd" | "backEnd"; target: number };

/** Pace is not shown before this Week: early rates say nothing. */
export const GOAL_PACE_MIN_WEEK = 8;

export function getCareerGoalMilestone(
  state: CareerRunState,
): CareerGoalMilestone | null {
  const progress = evaluateCareerGoalProgress(state);
  if (progress.isAchieved) return null;

  if (progress.goalId === "climb_to_lead") {
    const rank = getSeniorityRank(progress.currentSeniority ?? "Unemployed");
    return {
      kind: "seniority",
      nextSeniority: SENIORITY_RANK_ORDER[rank + 1] ?? "Lead",
    };
  }
  if (progress.goalId === "financial_freedom") {
    const step = FINANCIAL_FREEDOM_TARGET_MONEY / 4;
    const next = Math.min(
      FINANCIAL_FREEDOM_TARGET_MONEY,
      (Math.floor(Math.max(0, progress.currentValue) / step) + 1) * step,
    );
    return { kind: "money", amount: next };
  }
  const front = progress.frontEndSkill ?? 0;
  const back = progress.backEndSkill ?? 0;
  return {
    kind: "polyglot",
    track: front <= back ? "frontEnd" : "backEnd",
    target: POLYGLOT_TARGET_SKILL,
  };
}

/**
 * Weeks left at the run's average pace so far (linear extrapolation of the
 * goal's progress). `null` while it would be noise or when there is no progress.
 */
export function estimateGoalWeeksRemaining(
  state: CareerRunState,
): number | null {
  const progress = evaluateCareerGoalProgress(state);
  if (progress.isAchieved) return 0;
  if (state.currentWeek < GOAL_PACE_MIN_WEEK) return null;
  const fraction = progress.progressPercent / 100;
  if (fraction <= 0) return null;
  return Math.round((state.currentWeek * (1 - fraction)) / fraction);
}
