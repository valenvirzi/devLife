import { advanceWeek } from "../gameEngine/advanceWeek";
import {
  calculateCareerGrade,
  calculateNetWorth,
  CAREER_HORIZON_WEEKS,
  checkImmediateCareerGoalVictory,
} from "../gameEngine/careerLifecycle";
import {
  claimCourseFinalProjectRewards,
  enrollInCourse,
  workOnCourseFinalProject,
} from "../gameEngine/courseEngine";
import { decompress } from "../gameEngine/decompress";
import { getMaxAvailableJobsAmountPossible } from "../gameEngine/getMaxAvailableJobsAmountPossible";
import {
  createInitialPersistedState,
  type PersistedGameState,
} from "../gameEngine/initialRun";
import type { CareerGoalId } from "../gameEngine/interfaces/CareerGoal";
import type { PerkDefinition } from "../gameEngine/interfaces/Perk";
import { getShopItemById } from "../gameEngine/itemsGeneration";
import {
  acceptJobOffer,
  applyToJobOffer,
} from "../gameEngine/jobApplications";
import {
  acceptConversionOffer,
  claimJobTaskReward,
  requestPromotion,
  workOnJobTask,
} from "../gameEngine/jobEngine";
import { lookForJobs } from "../gameEngine/jobsGeneration";
import {
  getEffectiveJobFocusStress,
  getPerkById,
  openPerkDraft,
  selectPerk,
} from "../gameEngine/perks";
import {
  getRandomEventById,
  resolveRandomEventChoice,
} from "../gameEngine/randomEvents";
import { buyShopItem } from "../gameEngine/shopEngine";
import {
  DEFAULT_FOCUSED_SESSION_CHANCE,
  DEFAULT_GRADE_DISTRIBUTION,
  DEFAULT_SAMPLE_INTERVAL_WEEKS,
  FOCUSED_SESSION_MIN_FOCUS,
  MAX_ACTIONS_PER_WEEK,
  SIM_GRADES,
  type SimGrade,
} from "./constants";
import {
  calculateBonusProgress,
  getContextBaseProgress,
  getFocusCost,
  recordMinigameStats,
  updateStreak,
  type MinigameContext,
} from "../gameEngine/minigames/focusedSession";
import { clampStatValue } from "../gameEngine/playerStatsFunctions";
import { createSeededRng, type Rng } from "./rng";
import {
  getCourseById,
  getStrategy,
  type SimAction,
  type SimStrategy,
  type StrategyContext,
} from "./strategies";
import type { RunRecord, SimStrategyId, WeekSample } from "./types";

export interface RunConfig {
  goal: CareerGoalId;
  strategy: SimStrategyId;
  seed: number;
  focusedSessionChance?: number;
  gradeDistribution?: Record<SimGrade, number>;
  sampleIntervalWeeks?: number;
  backgroundId?: string;
  activeModifiers?: string[];
}

interface Tracker {
  firstJobWeek: number | null;
  firstJobSalary: number | null;
  firstJobSeniority: string | null;
  firstLevelWeek: number | null;
  applications: number;
  acceptedApplications: number;
  jobsHeld: number;
  conversions: number;
  offersBySeniority: Record<string, number>;
  gradeCounts: Record<SimGrade, number>;
  perkPicks: string[];
  eventIds: string[];
  samples: WeekSample[];
  minFocus: number;
  zeroFocusWeeks: number;
  maxJobStress: number;
  jobStressWeeks: number;
  jobTaskSessions: number;
  finalProjectSessions: number;
}

function createTracker(initialFocus: number): Tracker {
  const gradeCounts = Object.fromEntries(
    SIM_GRADES.map((grade) => [grade, 0]),
  ) as Record<SimGrade, number>;

  return {
    firstJobWeek: null,
    firstJobSalary: null,
    firstJobSeniority: null,
    firstLevelWeek: null,
    applications: 0,
    acceptedApplications: 0,
    jobsHeld: 0,
    conversions: 0,
    offersBySeniority: {},
    gradeCounts,
    perkPicks: [],
    eventIds: [],
    samples: [],
    minFocus: initialFocus,
    zeroFocusWeeks: 0,
    maxJobStress: 0,
    jobStressWeeks: 0,
    jobTaskSessions: 0,
    finalProjectSessions: 0,
  };
}

function sampleOf(state: PersistedGameState): WeekSample {
  return {
    week: state.currentWeek,
    level: state.player.level,
    cash: state.player.money,
    focus: state.player.currentFocus,
    energy: state.player.currentEnergy,
    programmingSkills: state.player.programmingSkills,
  };
}

function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function pickGrade(
  rng: Rng,
  distribution: Record<SimGrade, number>,
): SimGrade {
  const roll = rng();
  let cumulative = 0;
  for (const grade of SIM_GRADES) {
    cumulative += distribution[grade];
    if (roll < cumulative) return grade;
  }
  return "F";
}

interface FocusedRoll {
  grade: SimGrade;
  bonusProgress: number;
}

/**
 * Rolls a simulated Focused Session with the engine's own payoff rules (grade
 * multiplier, streak bonus). It only happens when the player can pay the Focus
 * cost, like the Focus button's disabled-with-reason in the app.
 */
function rollFocusedSession(
  ctx: StrategyContext,
  state: PersistedGameState,
  context: MinigameContext,
  tracker: Tracker,
  gradeDistribution: Record<SimGrade, number>,
): FocusedRoll | null {
  if (ctx.focusedSessionChance <= 0) return null;
  // A player watches the Focus bar: no minigame rounds while Focus is low.
  if (state.player.currentFocus < FOCUSED_SESSION_MIN_FOCUS) return null;
  if (ctx.rng() >= ctx.focusedSessionChance) return null;

  const grade = pickGrade(ctx.rng, gradeDistribution);
  tracker.gradeCounts[grade] += 1;
  return {
    grade,
    bonusProgress: calculateBonusProgress({
      baseProgress: getContextBaseProgress(state, context),
      grade,
      streak: state.focusStreak,
    }),
  };
}

/** Charges the Focus cost and updates the streak and run stats after the round. */
function settleFocusedSession(
  state: PersistedGameState,
  roll: FocusedRoll | null,
): PersistedGameState {
  if (!roll) return state;
  const streak = updateStreak(
    state.focusStreak,
    state.minigameStats.bestStreak,
    roll.grade,
  );
  const focusSpent = Math.min(
    state.player.currentFocus,
    getFocusCost(roll.grade),
  );
  return {
    ...state,
    player: {
      ...state.player,
      currentFocus: clampStatValue(
        state.player.currentFocus - focusSpent,
        state.player.focusMax,
      ),
    },
    focusStreak: streak.streak,
    minigameStats: recordMinigameStats(
      state.minigameStats,
      roll.grade,
      streak.bestStreak,
    ),
  };
}

function trackLevel(state: PersistedGameState, tracker: Tracker): void {
  if (tracker.firstLevelWeek === null && state.player.level > 1) {
    tracker.firstLevelWeek = state.currentWeek;
  }
}

function executeAction(
  state: PersistedGameState,
  action: SimAction,
  ctx: StrategyContext,
  tracker: Tracker,
  gradeDistribution: Record<SimGrade, number>,
): PersistedGameState {
  switch (action.type) {
    case "resolveEvent": {
      const result = resolveRandomEventChoice(state, action.choice, ctx.rng);
      if (!result.ok) return state;
      tracker.eventIds.push(result.summary.eventId);
      return result.state;
    }
    case "openPerkDraft": {
      const result = openPerkDraft(state, ctx.rng);
      return result.ok ? result.state : state;
    }
    case "selectPerk": {
      const result = selectPerk(state, action.perkId);
      if (!result.ok) return state;
      tracker.perkPicks.push(action.perkId);
      return result.state;
    }
    case "searchJobs": {
      if (state.currentJobSearchTries >= state.player.maxJobSearchTries) {
        return state;
      }
      if (
        state.availableJobs.length >= getMaxAvailableJobsAmountPossible()
      ) {
        return state;
      }
      const newJobs = lookForJobs(
        state.player,
        state.availableJobs,
        state.currentJob,
        ctx.rng,
        state.activeModifiers,
      );
      for (const job of newJobs) {
        tracker.offersBySeniority[job.seniorityLevel] =
          (tracker.offersBySeniority[job.seniorityLevel] ?? 0) + 1;
      }
      return {
        ...state,
        availableJobs: [...state.availableJobs, ...newJobs],
        currentJobSearchTries: state.currentJobSearchTries + 1,
      };
    }
    case "applyToJob": {
      const result = applyToJobOffer(state, action.jobId, ctx.rng);
      if (!result.ok) return state;
      tracker.applications += 1;
      if (result.accepted) {
        tracker.acceptedApplications += 1;
      }
      return result.state;
    }
    case "acceptJobOffer": {
      const result = acceptJobOffer(state, action.jobId, ctx.rng);
      if (!result.ok) return state;
      tracker.jobsHeld += 1;
      if (tracker.firstJobWeek === null) {
        tracker.firstJobWeek = state.currentWeek;
        tracker.firstJobSalary = result.job.salary;
        tracker.firstJobSeniority = result.job.seniorityLevel;
      }
      return result.state;
    }
    case "requestPromotion": {
      const result = requestPromotion(state, ctx.rng);
      if (!result.ok) return state;
      if (result.approved) tracker.jobsHeld += 1;
      return result.state;
    }
    case "acceptConversionOffer": {
      const result = acceptConversionOffer(state, ctx.rng);
      if (!result.ok) return state;
      tracker.conversions += 1;
      tracker.jobsHeld += 1;
      return result.state;
    }
    case "workJobTask": {
      const roll = rollFocusedSession(
        ctx,
        state,
        "jobTask",
        tracker,
        gradeDistribution,
      );
      const result = workOnJobTask(state, roll?.bonusProgress ?? 0, ctx.rng);
      if (!result.ok) return state;
      tracker.jobTaskSessions += 1;
      return settleFocusedSession(result.state, roll);
    }
    case "claimJobTask": {
      const result = claimJobTaskReward(state, ctx.rng);
      return result.ok ? result.state : state;
    }
    case "enrollInCourse": {
      const course = getCourseById(action.courseId);
      if (!course) return state;
      const result = enrollInCourse(state, course);
      return result.ok ? result.state : state;
    }
    case "workFinalProject": {
      const roll = rollFocusedSession(
        ctx,
        state,
        "finalProject",
        tracker,
        gradeDistribution,
      );
      const result = workOnCourseFinalProject(
        state,
        roll?.bonusProgress ?? 0,
        ctx.rng,
      );
      if (!result.ok) return state;
      tracker.finalProjectSessions += 1;
      return settleFocusedSession(result.state, roll);
    }
    case "claimCourse": {
      const result = claimCourseFinalProjectRewards(state);
      return result.ok ? result.state : state;
    }
    case "decompress": {
      const result = decompress(state);
      return result.ok ? result.state : state;
    }
    case "buyItem": {
      const item = getShopItemById(action.itemId);
      if (!item || item.itemType !== "passive") return state;
      const result = buyShopItem(state, item);
      return result.ok ? result.state : state;
    }
    default: {
      return state;
    }
  }
}

function getPerkDraft(state: PersistedGameState): PerkDefinition[] {
  if (!state.pendingPerkDraft) return [];
  return state.pendingPerkDraft
    .map((perkId) => getPerkById(perkId))
    .filter((perk): perk is PerkDefinition => perk !== undefined);
}

/**
 * Runs one full Career Run through the pure engine with a seeded rng. The only
 * inputs are the engine state transitions; no store, React or browser APIs.
 */
export function runCareer(config: RunConfig): RunRecord {
  const rng = createSeededRng(config.seed);
  const strategy: SimStrategy = getStrategy(config.strategy);
  const focusedSessionChance =
    config.focusedSessionChance ?? DEFAULT_FOCUSED_SESSION_CHANCE;
  const gradeDistribution =
    config.gradeDistribution ?? DEFAULT_GRADE_DISTRIBUTION;
  const sampleIntervalWeeks =
    config.sampleIntervalWeeks ?? DEFAULT_SAMPLE_INTERVAL_WEEKS;
  const ctx: StrategyContext = {
    rng,
    goal: config.goal,
    focusedSessionChance,
    actionsThisWeek: 0,
  };

  let state: PersistedGameState = createInitialPersistedState({
    playerName: "Sim",
    careerGoalId: config.goal,
    backgroundId: config.backgroundId,
    activeModifiers: config.activeModifiers,
    startImmediately: true,
  });
  const tracker = createTracker(state.player.currentFocus);
  tracker.samples.push(sampleOf(state));

  let guardWeeks = 0;
  while (
    state.activeScorecard === null &&
    state.runStatus === "active" &&
    guardWeeks < CAREER_HORIZON_WEEKS + 1
  ) {
    guardWeeks += 1;
    ctx.actionsThisWeek = 0;

    for (let step = 0; step < MAX_ACTIONS_PER_WEEK; step += 1) {
      if (state.activeScorecard !== null) break;

      const pendingEventId = state.randomEvents.pendingEvent?.eventId;
      let action: SimAction | null;
      if (pendingEventId) {
        const event = getRandomEventById(pendingEventId);
        action = event
          ? { type: "resolveEvent", choice: strategy.pickEventChoice(event, ctx) }
          : null;
      } else if (state.player.pendingUpgrades > 0) {
        const draft = getPerkDraft(state);
        action =
          draft.length > 0
            ? { type: "selectPerk", perkId: strategy.pickPerk(draft, ctx) }
            : { type: "openPerkDraft" };
      } else {
        action = strategy.nextAction(state, ctx);
      }

      if (!action) break;

      const nextState = executeAction(
        state,
        action,
        ctx,
        tracker,
        gradeDistribution,
      );
      if (nextState === state) break;

      state = checkImmediateCareerGoalVictory(nextState).state;
      ctx.actionsThisWeek += 1;
      trackLevel(state, tracker);
    }

    if (state.activeScorecard !== null) break;

    const { state: advancedState, recap } = advanceWeek(state, rng);
    state = advancedState;
    trackLevel(state, tracker);

    tracker.minFocus = Math.min(tracker.minFocus, state.player.currentFocus);
    if (state.player.currentFocus === 0) tracker.zeroFocusWeeks += 1;
    if (state.currentJob) {
      const stress = getEffectiveJobFocusStress(
        state.player,
        state.currentJob,
        state.activeModifiers,
      );
      tracker.maxJobStress = Math.max(tracker.maxJobStress, stress);
      tracker.jobStressWeeks += 1;
    }
    if (state.currentWeek % sampleIntervalWeeks === 0) {
      tracker.samples.push(sampleOf(state));
    }

    if (recap.careerOutcome || recap.blockedByPendingEvent || recap.blockedByRunEnd) {
      break;
    }
  }

  const scorecard = state.activeScorecard;
  const skills = state.player.skills;
  const languageValues = Object.values(skills.languages);
  const frameworkValues = Object.values(skills.frameworks);

  return {
    goal: config.goal,
    strategy: config.strategy,
    seed: config.seed,
    outcome: scorecard?.outcome ?? null,
    weeksPlayed: state.currentWeek,
    careerGrade: scorecard?.grade ?? null,
    careerScore: scorecard
      ? calculateCareerGrade(state, scorecard.outcome).score
      : null,
    firstJobWeek: tracker.firstJobWeek,
    firstJobSalary: tracker.firstJobSalary,
    firstJobSeniority: tracker.firstJobSeniority,
    firstLevelWeek: tracker.firstLevelWeek,
    levelsGained: state.player.level - 1,
    tasksCompleted: state.totalTasksCompleted,
    jobTaskSessions: tracker.jobTaskSessions,
    coursesCompleted: state.player.completedCoursesIds.length,
    finalProjectSessions: tracker.finalProjectSessions,
    applications: tracker.applications,
    acceptedApplications: tracker.acceptedApplications,
    jobsHeld: tracker.jobsHeld,
    promotions: state.promotionsEarned,
    conversions: tracker.conversions,
    offersBySeniority: tracker.offersBySeniority,
    gradeCounts: tracker.gradeCounts,
    perkPicks: tracker.perkPicks,
    eventIds: tracker.eventIds,
    samples: tracker.samples,
    finalSkills: {
      programmingSkills: state.player.programmingSkills,
      softSkills: state.player.softSkills,
      learningSkills: state.player.learningSkills,
      frontEnd: skills.specializations.frontEnd ?? 0,
      backEnd: skills.specializations.backEnd ?? 0,
      teamLead: skills.specializations.teamLead ?? 0,
      languageAverage: mean(languageValues),
      frameworkAverage: mean(frameworkValues),
    },
    peakSeniority: scorecard?.peakSeniority ?? state.peakSeniority,
    netWorth: calculateNetWorth(state),
    minFocus: tracker.minFocus,
    zeroFocusWeeks: tracker.zeroFocusWeeks,
    maxJobStress: tracker.maxJobStress,
    jobStressWeeks: tracker.jobStressWeeks,
  };
}
