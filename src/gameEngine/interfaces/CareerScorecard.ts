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
  careerGoalId?: string;
  grade: CareerGrade;
  weeksPlayed: number;
  peakSeniority: string;
  netWorth: number;
  highestLevel: number;
  tasksCompleted: number;
  coursesCompleted: number;
}
