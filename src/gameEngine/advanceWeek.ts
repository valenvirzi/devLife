import {
  BURNOUT_ZERO_FOCUS_LIMIT,
  BANKRUPTCY_DEBT_WEEKS_LIMIT,
  BANKRUPTCY_INSOLVENCY_FLOOR,
  CAREER_HORIZON_WEEKS,
  finalizeCareerRunOutcome,
  isCareerGoalAchieved,
  updateRunPeakMetrics,
} from "./careerLifecycle";
import { advanceCourseDeadline } from "./courseEngine";
import { expireJobOffers } from "./expireJobOffers";
import type { CareerRunState } from "./initialRun";
import type { CareerOutcome } from "./interfaces/CareerScorecard";
import type { PassiveItem } from "./interfaces/Item";
import type { RandomEventDefinition } from "./interfaces/RandomEvent";
import { processWeeklyJobTick } from "./jobEngine";
import {
  getEffectiveJobFocusStress,
  getEffectiveSideHustleIncome,
  getEffectiveWeeklySalary,
} from "./perks";
import { clampStatValue } from "./playerStatsFunctions";
import { bumpRunStat } from "./runStats";
import { runModifiers, tickTimedUpkeeps } from "./runSetup";
import { rollRandomEventForWeek } from "./randomEvents";
import { appendRunLogEntries, createWarningLog } from "./runLog";
import {
  calculateWeeklyExpenseBreakdown,
  calculateWeeklyExpenses,
  calculateWeeklyUpkeep,
  getWeeklyExpenseExtras,
  type WeeklyExpenseBreakdown,
} from "./weeklyExpenses";

export {
  calculateWeeklyExpenseBreakdown,
  calculateWeeklyExpenses,
  calculateWeeklyUpkeep,
  type WeeklyExpenseBreakdown,
};

export type WeekRecapAlertSeverity = "info" | "warning" | "danger";

export interface WeekRecapAlert {
  id: string;
  severity: WeekRecapAlertSeverity;
  titleKey: string;
  messageKey: string;
  params?: Record<string, string | number>;
}

export interface WeekRecap {
  week: number;
  salary: number;
  sideHustleIncome?: number;
  baseExpenses: number;
  weeklyUpkeep: number;
  totalExpenses: number;
  netCashChange: number;
  energyDelta: number;
  focusDelta: number;
  jobFocusStress: number;
  expiredOffersCount: number;
  alerts: WeekRecapAlert[];
  requiresModal: boolean;
  triggeredEventId?: string;
  blockedByPendingEvent?: boolean;
  blockedByRunEnd?: boolean;
  careerOutcome?: CareerOutcome;
  skillsGained: Record<string, number>;
}

export interface AdvanceWeekOptions {
  itemsCatalog?: readonly PassiveItem[];
  randomEventsDeck?: readonly RandomEventDefinition[];
}

export interface AdvanceWeekResult<T extends CareerRunState = CareerRunState> {
  state: T;
  recap: WeekRecap;
}

export function advanceWeek<T extends CareerRunState>(
  state: T,
  rng: () => number = Math.random,
  options?: AdvanceWeekOptions,
): AdvanceWeekResult<T> {
  if (state.activeScorecard !== null || state.runStatus === "failed") {
    return {
      state,
      recap: {
        week: state.currentWeek,
        salary: 0,
        baseExpenses: 0,
        weeklyUpkeep: 0,
        totalExpenses: 0,
        netCashChange: 0,
        energyDelta: 0,
        focusDelta: 0,
        jobFocusStress: 0,
        expiredOffersCount: 0,
        alerts: [],
        requiresModal: false,
        blockedByRunEnd: true,
        skillsGained: {},
      },
    };
  }

  if (state.randomEvents.pendingEvent) {
    return {
      state,
      recap: {
        week: state.currentWeek,
        salary: 0,
        baseExpenses: 0,
        weeklyUpkeep: 0,
        totalExpenses: 0,
        netCashChange: 0,
        energyDelta: 0,
        focusDelta: 0,
        jobFocusStress: 0,
        expiredOffersCount: 0,
        alerts: [],
        requiresModal: false,
        triggeredEventId: state.randomEvents.pendingEvent.eventId,
        blockedByPendingEvent: true,
        skillsGained: {},
      },
    };
  }

  const { player, currentJob } = state;
  const nextWeek = state.currentWeek + 1;

  const modifiers = runModifiers(state);
  const { baseExpenses, weeklyUpkeep, totalExpenses } =
    calculateWeeklyExpenseBreakdown(
      player,
      options?.itemsCatalog,
      getWeeklyExpenseExtras(state, nextWeek),
    );
  const salary = getEffectiveWeeklySalary(player, currentJob);
  const sideHustleIncome = getEffectiveSideHustleIncome(player);
  const netCashChange = salary + sideHustleIncome - totalExpenses;
  const nextMoney = player.money + netCashChange;

  const nextEnergy = clampStatValue(
    player.currentEnergy + player.energyRecovery,
    player.energyMax,
  );
  const energyDelta = nextEnergy - player.currentEnergy;

  const courseDeadlineTick = advanceCourseDeadline(
    state.currentCourse,
    state.currentCourseFinalProject,
  );

  const jobFocusStress = getEffectiveJobFocusStress(
    player,
    currentJob,
    state.activeModifiers,
  );
  const recoveredFocus = clampStatValue(
    player.currentFocus + player.focusRecovery - jobFocusStress,
    player.focusMax,
  );
  const baseNextFocus = clampStatValue(
    recoveredFocus - courseDeadlineTick.focusPenalty,
    player.focusMax,
  );

  const remainingJobs = expireJobOffers(player, state.availableJobs, rng);
  const expiredOffersCount = state.availableJobs.length - remainingJobs.length;

  const preJobTickState: T = {
    ...state,
    player: {
      ...player,
      age: player.age + 1,
      money: nextMoney,
      currentEnergy: nextEnergy,
      currentFocus: baseNextFocus,
      experience: player.experience + (currentJob ? 1 : 0),
      currentJobTenure: currentJob
        ? (player.currentJobTenure ?? 0) + 1
        : undefined,
    },
    currentWeek: nextWeek,
    currentJobSearchTries: 0,
    availableJobs: remainingJobs,
    currentCourse: courseDeadlineTick.currentCourse,
    currentCourseFinalProject: courseDeadlineTick.currentCourseFinalProject,
    weeklyExpenses: totalExpenses,
    timedUpkeeps: tickTimedUpkeeps(state.timedUpkeeps),
  };

  const jobTick = processWeeklyJobTick(preJobTickState, rng);
  const postTickState = updateRunPeakMetrics(jobTick.state, currentJob);
  const nextFocus = postTickState.player.currentFocus;
  const focusDelta = nextFocus - player.currentFocus;

  const alerts: WeekRecapAlert[] = [...jobTick.alerts];

  if (courseDeadlineTick.alert) {
    alerts.push(courseDeadlineTick.alert);
  }

  const nextConsecutiveZeroFocusWeeks =
    nextFocus === 0 ? state.consecutiveZeroFocusWeeks + 1 : 0;
  const isBurnoutDefeat =
    nextConsecutiveZeroFocusWeeks >= BURNOUT_ZERO_FOCUS_LIMIT;

  const warningLogs = [];
  if (nextFocus === 0 && !isBurnoutDefeat) {
    warningLogs.push(createWarningLog(nextWeek, "burnout"));
    alerts.push({
      id: "focus_depleted",
      severity: "warning",
      titleKey: "weekRecap.alerts.focusDepletedTitle",
      messageKey: "weekRecap.alerts.focusDepletedMessage",
      params: {
        streak: nextConsecutiveZeroFocusWeeks,
        limit: BURNOUT_ZERO_FOCUS_LIMIT,
      },
    });
  }

  const nextConsecutiveDebtWeeks =
    nextMoney < 0 ? state.consecutiveDebtWeeks + 1 : 0;
  const debtWeeksLimit =
    modifiers.bankruptcyGraceWeeks ?? BANKRUPTCY_DEBT_WEEKS_LIMIT;
  const insolvencyFloor =
    modifiers.insolvencyFloor ?? BANKRUPTCY_INSOLVENCY_FLOOR;
  const isInsolvencyDefeat = nextMoney < insolvencyFloor;
  const isDebtGraceDefeat = nextConsecutiveDebtWeeks >= debtWeeksLimit;
  const isBankruptcyDefeat = isInsolvencyDefeat || isDebtGraceDefeat;

  if (nextMoney < 0 && !isBankruptcyDefeat) {
    if (nextConsecutiveDebtWeeks === 1) {
      warningLogs.push(createWarningLog(nextWeek, "bankruptcy"));
    }
    alerts.push({
      id: "negative_balance",
      severity: "warning",
      titleKey: "weekRecap.alerts.negativeBalanceTitle",
      messageKey: "weekRecap.alerts.negativeBalanceMessage",
      params: {
        balance: Math.abs(nextMoney),
        debtWeeks: nextConsecutiveDebtWeeks,
        maxDebtWeeks: debtWeeksLimit,
      },
    });
  }

  let nextStats = postTickState.stats;
  if (state.currentJob && !postTickState.currentJob) {
    nextStats = { ...nextStats, hasBeenFired: 1, firedWeek: state.currentWeek };
  }
  if (postTickState.currentJob?.seniorityLevel === "Intern") {
    nextStats = bumpRunStat(nextStats, "internWeeks");
  }
  if (nextConsecutiveZeroFocusWeeks > state.consecutiveZeroFocusWeeks) {
    nextStats = bumpRunStat(nextStats, "burnoutWarnings");
  } else if (
    nextConsecutiveZeroFocusWeeks === 0 &&
    state.consecutiveZeroFocusWeeks > 0
  ) {
    nextStats = bumpRunStat(nextStats, "closeCalls");
  }
  if (nextConsecutiveDebtWeeks === 0 && state.consecutiveDebtWeeks >= 2) {
    nextStats = bumpRunStat(nextStats, "debtRecoveries");
  }

  const trackedState: T = {
    ...postTickState,
    stats: nextStats,
    consecutiveZeroFocusWeeks: nextConsecutiveZeroFocusWeeks,
    consecutiveDebtWeeks: nextConsecutiveDebtWeeks,
    ...(warningLogs.length > 0
      ? { runLog: appendRunLogEntries(postTickState.runLog, warningLogs) }
      : {}),
  };

  let triggeredOutcome: CareerOutcome | null = null;
  if (isBurnoutDefeat) {
    triggeredOutcome = "burnout";
  } else if (isBankruptcyDefeat) {
    triggeredOutcome = "bankruptcy";
  } else if (!trackedState.isEndlessMode) {
    if (isCareerGoalAchieved(trackedState)) {
      triggeredOutcome = "goal_achieved";
    } else if (nextWeek >= CAREER_HORIZON_WEEKS) {
      triggeredOutcome = "career_horizon";
    }
  }

  if (triggeredOutcome) {
    const finalized = finalizeCareerRunOutcome(trackedState, triggeredOutcome, {
      itemsCatalog: options?.itemsCatalog,
    });
    const recap: WeekRecap = {
      week: nextWeek,
      salary,
      ...(sideHustleIncome > 0 ? { sideHustleIncome } : {}),
      baseExpenses,
      weeklyUpkeep,
      totalExpenses,
      netCashChange,
      energyDelta,
      focusDelta,
      jobFocusStress,
      expiredOffersCount,
      alerts,
      requiresModal: false,
      careerOutcome: triggeredOutcome,
      skillsGained: jobTick.skillsGained,
    };

    return { state: finalized.state, recap };
  }

  const eventRoll = rollRandomEventForWeek(
    trackedState,
    nextWeek,
    rng,
    options?.randomEventsDeck,
  );

  const nextState: T = {
    ...trackedState,
    randomEvents: eventRoll.randomEvents,
    scheduledEvents: eventRoll.scheduledEvents,
  };
  const recap: WeekRecap = {
    week: nextWeek,
    salary,
    ...(sideHustleIncome > 0 ? { sideHustleIncome } : {}),
    baseExpenses,
    weeklyUpkeep,
    totalExpenses,
    netCashChange,
    energyDelta,
    focusDelta,
    jobFocusStress,
    expiredOffersCount,
    alerts,
    requiresModal:
      jobTick.requiresModal ||
      alerts.some(
        (alert) => alert.severity === "warning" || alert.severity === "danger",
      ),
    ...(eventRoll.triggeredEvent
      ? { triggeredEventId: eventRoll.triggeredEvent.id }
      : {}),
    skillsGained: jobTick.skillsGained,
  };

  return { state: nextState, recap };
}
