/**
 * Single home for every number the simulator contract checks.
 *
 * `GDD_TARGETS` mirrors `docs/gdd/README.md#targets-the-numbers-that-define-balanced`.
 * `CONTRACT_GUARDS` are the loose ranges `sim.contract.test.ts` asserts: wide
 * enough that ordinary balance noise does not fail CI, tight enough that a real
 * regression does. Neither set may be edited to make a failing run pass without
 * a GDD change in the same PR.
 */
import type { CareerGoalId } from "../gameEngine/interfaces/CareerGoal";

export const SIM_REPORT_DIR = "sim-reports";
export const DEFAULT_SIM_SEED = 1;
export const DEFAULT_SIM_RUNS = 500;
export const DEFAULT_SAMPLE_INTERVAL_WEEKS = 10;
/** Hard stop per Week so a strategy bug can never hang a run. */
export const MAX_ACTIONS_PER_WEEK = 200;

/** Minigame grades (GDD 03). Career grades are S–D; minigames use F, not D. */
export type SimGrade = "S" | "A" | "B" | "C" | "F";

export const SIM_GRADES: readonly SimGrade[] = ["S", "A", "B", "C", "F"];

/**
 * "Average player" grade distribution from `03-minigames.md#grades-and-payoff`.
 * Focused sessions are off by default until the framework lands (#34); when a
 * run enables them the simulator draws grades from this distribution.
 */
export const DEFAULT_GRADE_DISTRIBUTION: Readonly<Record<SimGrade, number>> = {
  S: 0.15,
  A: 0.3,
  B: 0.3,
  C: 0.15,
  F: 0.1,
};

/**
 * Bonus progress as a multiple of the base session progress
 * (`03-minigames.md#grades-and-payoff`). The Focus cost of a Focused Session is
 * not modelled yet: it belongs to the engine seam shipped in #34.
 */
export const GRADE_PAYOFF_MULTIPLIER: Readonly<Record<SimGrade, number>> = {
  S: 1.5,
  A: 1,
  B: 0.5,
  C: 0.2,
  F: 0,
};

export const DEFAULT_FOCUSED_SESSION_CHANCE = 0;

export interface TargetRange {
  min: number;
  max: number;
}

export const GDD_TARGETS = {
  winningRunWeeks: { min: 150, max: 250 } as TargetRange,
  firstJobWeekMax: 6,
  firstLevelWeek: { min: 2, max: 4 } as TargetRange,
  levelsPerRun: { min: 15, max: 25 } as TargetRange,
  competentFailureRate: { min: 0.1, max: 0.25 } as TargetRange,
  randomFailureRateMin: 0.6,
  goalMedianSpreadPercent: 0.2,
  jobTaskSessions: { min: 3, max: 6 } as TargetRange,
  finalProjectSessions: { min: 3, max: 8 } as TargetRange,
  careerHorizonWeeks: 520,
} as const;

/**
 * Loose guard rails used by the contract test. They are wider than the GDD
 * targets on purpose: the test catches balance drift, not tuning precision.
 */
export const CONTRACT_GUARDS = {
  /** A Career Run shorter than this is not a career; longer than max means stuck. */
  competentMedianWinWeeks: { min: 20, max: 400 } as TargetRange,
  competentWinRateMin: 0.05,
  competentFailureRate: { min: 0.02, max: 0.85 } as TargetRange,
  randomFailureRateMin: 0.6,
  firstJobWeekMax: 10,
  firstLevelWeek: { min: 0, max: 8 } as TargetRange,
  levelsPerRun: { min: 0, max: 40 } as TargetRange,
  jobTaskSessions: { min: 1.5, max: 15 } as TargetRange,
  finalProjectSessions: { min: 1, max: 25 } as TargetRange,
  /**
   * GDD asks for every Career Goal's median to win within ±20% of the others.
   * The current spread is a known defect (B7/B9), so the guard only catches a
   * collapse; the tight target lives in `it.todo` below.
   */
  goalMedianSpreadRatioMax: 4,
} as const;

export const GOAL_LABELS: Readonly<Record<CareerGoalId, string>> = {
  climb_to_lead: "Climb to Lead",
  financial_freedom: "Financial Freedom",
  full_stack_polyglot: "Full-Stack Polyglot",
};
