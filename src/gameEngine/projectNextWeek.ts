import {
  BANKRUPTCY_DEBT_WEEKS_LIMIT,
  BANKRUPTCY_INSOLVENCY_FLOOR,
  BURNOUT_ZERO_FOCUS_LIMIT,
} from "./careerLifecycle";
import { advanceCourseDeadline } from "./courseEngine";
import type { CareerRunState } from "./initialRun";
import type { PassiveItem } from "./interfaces/Item";
import {
  MAX_MISSED_TASK_STRIKES,
  MISSED_TASK_FOCUS_PENALTY,
} from "./jobEngine";
import {
  getEffectiveJobFocusStress,
  getEffectiveSideHustleIncome,
  getEffectiveWeeklySalary,
} from "./perks";
import { clampStatValue } from "./playerStatsFunctions";
import { runModifiers } from "./runSetup";
import {
  calculateWeeklyExpenseBreakdown,
  getWeeklyExpenseExtras,
} from "./weeklyExpenses";

export type ForecastRiskLevel = "none" | "warning" | "defeat";

export interface ProjectNextWeekOptions {
  itemsCatalog?: readonly PassiveItem[];
}

export interface NextWeekForecast {
  nextWeek: number;
  projectedEnergy: number;
  energyDelta: number;
  projectedFocus: number;
  focusDelta: number;
  jobFocusStress: number;
  courseFocusPenalty: number;
  taskFocusPenalty: number;
  salary: number;
  sideHustleIncome: number;
  baseExpenses: number;
  weeklyUpkeep: number;
  totalExpenses: number;
  netCashChange: number;
  projectedMoney: number;
  jobTaskExpiring: boolean;
  courseExpiring: boolean;
  firingRisk: boolean;
  burnoutRisk: ForecastRiskLevel;
  debtRisk: ForecastRiskLevel;
  nextConsecutiveZeroFocusWeeks: number;
  nextConsecutiveDebtWeeks: number;
  debtWeeksLimit: number;
  insolvencyFloor: number;
}

export type ProjectNextWeekInput = Pick<
  CareerRunState,
  | "player"
  | "currentWeek"
  | "currentJob"
  | "currentJobTask"
  | "currentJobMissedTasks"
  | "currentCourse"
  | "currentCourseFinalProject"
  | "consecutiveZeroFocusWeeks"
  | "consecutiveDebtWeeks"
  | "activeModifiers"
  | "timedUpkeeps"
>;

/**
 * Pure forecast of the deterministic outcomes of advancing one Week
 * (GDD 01 · The Week, GDD 06 · Header & navigation).
 *
 * Mirrors `advanceWeek` for cash, Energy, Focus, deadline expiries, and
 * Burnout/Bankruptcy risk so players can see danger before pressing Advance.
 */
export function projectNextWeek(
  state: ProjectNextWeekInput,
  options?: ProjectNextWeekOptions,
): NextWeekForecast {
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
  const projectedMoney = player.money + netCashChange;

  const projectedEnergy = clampStatValue(
    player.currentEnergy + player.energyRecovery,
    player.energyMax,
  );
  const energyDelta = projectedEnergy - player.currentEnergy;

  const courseDeadlineTick = advanceCourseDeadline(
    state.currentCourse,
    state.currentCourseFinalProject,
  );
  const courseExpiring = courseDeadlineTick.expiredCourse !== null;
  const courseFocusPenalty = courseDeadlineTick.focusPenalty;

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
    recoveredFocus - courseFocusPenalty,
    player.focusMax,
  );

  const task = state.currentJobTask;
  const isJobTaskIncomplete =
    currentJob !== null &&
    task !== null &&
    task.currentProgress < task.requiredProgress;
  const jobTaskExpiring = isJobTaskIncomplete && task.duration - 1 <= 0;
  const taskFocusPenalty = jobTaskExpiring ? MISSED_TASK_FOCUS_PENALTY : 0;
  const projectedFocus = clampStatValue(
    baseNextFocus - taskFocusPenalty,
    player.focusMax,
  );
  const focusDelta = projectedFocus - player.currentFocus;

  const firingRisk =
    jobTaskExpiring &&
    state.currentJobMissedTasks + 1 >= MAX_MISSED_TASK_STRIKES;

  const nextConsecutiveZeroFocusWeeks =
    projectedFocus === 0 ? state.consecutiveZeroFocusWeeks + 1 : 0;
  const burnoutRisk: ForecastRiskLevel =
    nextConsecutiveZeroFocusWeeks >= BURNOUT_ZERO_FOCUS_LIMIT
      ? "defeat"
      : projectedFocus === 0
        ? "warning"
        : "none";

  const nextConsecutiveDebtWeeks =
    projectedMoney < 0 ? state.consecutiveDebtWeeks + 1 : 0;
  const debtWeeksLimit =
    modifiers.bankruptcyGraceWeeks ?? BANKRUPTCY_DEBT_WEEKS_LIMIT;
  const insolvencyFloor =
    modifiers.insolvencyFloor ?? BANKRUPTCY_INSOLVENCY_FLOOR;
  const isBankruptcyDefeat =
    projectedMoney < insolvencyFloor ||
    nextConsecutiveDebtWeeks >= debtWeeksLimit;
  const debtRisk: ForecastRiskLevel = isBankruptcyDefeat
    ? "defeat"
    : projectedMoney < 0
      ? "warning"
      : "none";

  return {
    nextWeek,
    projectedEnergy,
    energyDelta,
    projectedFocus,
    focusDelta,
    jobFocusStress,
    courseFocusPenalty,
    taskFocusPenalty,
    salary,
    sideHustleIncome,
    baseExpenses,
    weeklyUpkeep,
    totalExpenses,
    netCashChange,
    projectedMoney,
    jobTaskExpiring,
    courseExpiring,
    firingRisk,
    burnoutRisk,
    debtRisk,
    nextConsecutiveZeroFocusWeeks,
    nextConsecutiveDebtWeeks,
    debtWeeksLimit,
    insolvencyFloor,
  };
}
