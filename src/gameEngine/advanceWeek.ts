import { advanceCourseDeadline } from "./courseEngine";
import { expireJobOffers } from "./expireJobOffers";
import type { CareerRunState } from "./initialRun";
import type { PassiveItem } from "./interfaces/Item";
import { processWeeklyJobTick } from "./jobEngine";
import { clampStatValue } from "./playerStatsFunctions";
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
}

export interface AdvanceWeekOptions {
  itemsCatalog?: readonly PassiveItem[];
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
  const { player, currentJob } = state;
  const nextWeek = state.currentWeek + 1;

  const { baseExpenses, weeklyUpkeep, totalExpenses } =
    calculateWeeklyExpenseBreakdown(player, options?.itemsCatalog);
  const salary = currentJob?.salary ?? 0;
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

  const jobFocusStress = Math.max(0, currentJob?.statImpact.focus ?? 0);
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
  const nextState = jobTick.state;
  const nextFocus = nextState.player.currentFocus;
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
  };

  return { state: nextState, recap };
}
