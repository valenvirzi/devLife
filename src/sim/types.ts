import type { CareerGoalId } from "../gameEngine/interfaces/CareerGoal";
import type {
  CareerGrade,
  CareerOutcome,
} from "../gameEngine/interfaces/CareerScorecard";
import type { SimGrade } from "./constants";

export type SimStrategyId = "random" | "competent" | "grinder" | "scholar";

export const SIM_STRATEGY_IDS: readonly SimStrategyId[] = [
  "random",
  "competent",
  "grinder",
  "scholar",
];

export type SimGoalSelection = CareerGoalId | "all";
export type SimStrategySelection = SimStrategyId | "all";

export interface SimOptions {
  runs: number;
  strategy: SimStrategySelection;
  goal: SimGoalSelection;
  seed: number;
  /** Probability that a Work Session is played as a Focused Session. */
  focusedSessionChance?: number;
  /** Grade weights for Focused Sessions; normalized before use. */
  gradeDistribution?: Record<SimGrade, number>;
  sampleIntervalWeeks?: number;
  /** Background every simulated run starts with (default Self-Taught). */
  backgroundId?: string;
  /** Challenge Modifiers active in every simulated run. */
  activeModifiers?: string[];
}

export interface WeekSample {
  week: number;
  level: number;
  cash: number;
  focus: number;
  energy: number;
  programmingSkills: number;
}

export interface RunRecord {
  goal: CareerGoalId;
  strategy: SimStrategyId;
  seed: number;
  /** `null` only if the run never ended (should not happen with the horizon). */
  outcome: CareerOutcome | null;
  weeksPlayed: number;
  careerGrade: CareerGrade | null;
  /** Raw Scorecard score, kept so grade thresholds can be tuned from the report. */
  careerScore: number | null;
  firstJobWeek: number | null;
  firstJobSalary: number | null;
  firstJobSeniority: string | null;
  firstLevelWeek: number | null;
  levelsGained: number;
  tasksCompleted: number;
  jobTaskSessions: number;
  coursesCompleted: number;
  finalProjectSessions: number;
  applications: number;
  acceptedApplications: number;
  jobsHeld: number;
  promotions: number;
  conversions: number;
  offersBySeniority: Record<string, number>;
  gradeCounts: Record<SimGrade, number>;
  perkPicks: string[];
  eventIds: string[];
  samples: WeekSample[];
  finalSkills: {
    programmingSkills: number;
    softSkills: number;
    learningSkills: number;
    frontEnd: number;
    backEnd: number;
    teamLead: number;
    languageAverage: number;
    frameworkAverage: number;
  };
  peakSeniority: string;
  netWorth: number;
  minFocus: number;
  zeroFocusWeeks: number;
  maxJobStress: number;
  jobStressWeeks: number;
}

export interface Percentiles {
  p10: number | null;
  p50: number | null;
  p90: number | null;
  count: number;
}

export interface CurvePoint {
  week: number;
  runs: number;
  medianLevel: number;
  medianCash: number;
  medianFocus: number;
  medianProgrammingSkills: number;
}

export interface SimGroupSummary {
  strategy: SimStrategyId;
  goal: CareerGoalId;
  runs: number;
  wins: number;
  failures: number;
  horizons: number;
  winRate: number;
  failureRate: number;
  failCauses: { burnout: number; bankruptcy: number };
  weeksToWin: Percentiles;
  weeksPlayed: Percentiles;
  firstJobWeek: {
    median: number | null;
    byWeek6Share: number | null;
    runsWithJob: number;
  };
  firstLevelWeek: Percentiles;
  levelsPerRun: Percentiles;
  careerGrades: Record<CareerGrade, number>;
  tasks: { completedMean: number; sessionsPerTaskMean: number | null };
  projects: {
    completedMean: number;
    sessionsPerProjectMean: number | null;
  };
  gradeDistribution: { rounds: number; counts: Record<SimGrade, number> };
  perkPickRates: Record<string, number>;
  events: {
    perRunMean: number;
    per100Weeks: number;
    uniqueMean: number;
    repeatShare: number;
  };
  curves: CurvePoint[];
  finalSkills: {
    programmingSkills: number;
    softSkills: number;
    learningSkills: number;
    frontEnd: number;
    backEnd: number;
    teamLead: number;
    languageAverage: number;
    frameworkAverage: number;
  };
  employment: {
    firstJobPaidZeroShare: number | null;
    firstJobMedianSalary: number | null;
    jobsHeldMean: number;
    applicationsMean: number;
    promotionsMean: number;
    conversionsMean: number;
    offersBySeniority: Record<string, number>;
  };
  focus: {
    medianMinFocus: number;
    zeroFocusWeekShare: number;
    maxJobStressMedian: number;
  };
  /**
   * Achievement-shaped milestones until Achievements ship (#4x). These are
   * derived from run records, never from the store, so they stay deterministic.
   */
  achievementRates: Record<string, number>;
}

export interface SimReportMeta {
  totalRuns: number;
  runsPerGroup: number;
  seed: number;
  strategies: SimStrategyId[];
  goals: CareerGoalId[];
  focusedSessionChance: number;
  gradeDistribution: Record<SimGrade, number>;
  sampleIntervalWeeks: number;
}

export interface SimReport {
  meta: SimReportMeta;
  groups: SimGroupSummary[];
  runs: RunRecord[];
}
