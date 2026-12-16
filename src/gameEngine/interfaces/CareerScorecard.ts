import type { CareerGoalId } from "./CareerGoal";
import type { MinigameStats, RunLogEntry } from "./Persistence";

export type CareerGrade = "S" | "A" | "B" | "C" | "D";

export type CareerOutcome =
  | "goal_achieved"
  | "career_horizon"
  | "burnout"
  | "bankruptcy";

export interface CareerScorecard {
  id: string;
  playerName: string;
  completedAt: string;
  outcome: CareerOutcome;
  careerGoalId?: CareerGoalId;
  grade: CareerGrade;
  weeksPlayed: number;
  peakSeniority: string;
  peakSalary?: number;
  netWorth: number;
  highestLevel: number;
  tasksCompleted: number;
  coursesCompleted: number;
  acquiredPerks?: string[];
  backgroundId?: string;
  activeModifiers?: string[];
  minigameStats?: MinigameStats;
  runLog?: RunLogEntry[];
}
