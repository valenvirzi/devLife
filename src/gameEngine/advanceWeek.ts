import { advanceCourseDeadline } from "./courseEngine";
import { expireJobOffers } from "./expireJobOffers";
import type { CareerRunState } from "./initialRun";
import type { PassiveItem } from "./interfaces/Item";
import type { RandomEventDefinition } from "./interfaces/RandomEvent";
import { processWeeklyJobTick } from "./jobEngine";
import {
  getEffectiveJobFocusStress,
  getEffectiveWeeklySalary,
} from "./perks";
import { clampStatValue } from "./playerStatsFunctions";
import { rollRandomEventForWeek } from "./randomEvents";
import {
  calculateWeeklyExpenseBreakdown,
  calculateWeeklyExpenses,
  calculateWeeklyUpkeep,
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
      },
    };
  }

  const { player, currentJob } = state;
  const nextWeek = state.currentWeek + 1;

  const { baseExpenses, weeklyUpkeep, totalExpenses } =
    calculateWeeklyExpenseBreakdown(player, options?.itemsCatalog);
  const salary = getEffectiveWeeklySalary(player, currentJob);
  const netCashChange = salary - totalExpenses;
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

  const jobFocusStress = getEffectiveJobFocusStress(player, currentJob);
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
  };

  const jobTick = processWeeklyJobTick(preJobTickState, rng);
  const postTickState = jobTick.state;
  const nextFocus = postTickState.player.currentFocus;
  const focusDelta = nextFocus - player.currentFocus;

  const alerts: WeekRecapAlert[] = [...jobTick.alerts];

  if (courseDeadlineTick.alert) {
    alerts.push(courseDeadlineTick.alert);
  }

  if (nextFocus === 0) {
    alerts.push({
      id: "focus_depleted",
      severity: "warning",
      titleKey: "weekRecap.alerts.focusDepletedTitle",
      messageKey: "weekRecap.alerts.focusDepletedMessage",
    });
  }

  if (nextMoney < 0) {
    alerts.push({
      id: "negative_balance",
      severity: "warning",
      titleKey: "weekRecap.alerts.negativeBalanceTitle",
      messageKey: "weekRecap.alerts.negativeBalanceMessage",
      params: { balance: Math.abs(nextMoney) },
    });
  }

  const eventRoll = rollRandomEventForWeek(
    postTickState,
    nextWeek,
    rng,
    options?.randomEventsDeck,
  );

  const nextState: T = {
    ...postTickState,
    randomEvents: eventRoll.randomEvents,
  };
  const recap: WeekRecap = {
    week: nextWeek,
    salary,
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
  };

  return { state: nextState, recap };
}
