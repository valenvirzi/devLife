export type CareerGoalId =
  | "climb_to_lead"
  | "financial_freedom"
  | "full_stack_polyglot";

export type CareerRunStatus = "setup" | "active" | "completed" | "failed";

export interface CareerGoalDefinition {
  id: CareerGoalId;
  titleKey: string;
  descriptionKey: string;
  targetSummaryKey: string;
  targetValue: number;
}

export interface CareerGoalProgress {
  goalId: CareerGoalId;
  isAchieved: boolean;
  progressPercent: number;
  currentValue: number;
  targetValue: number;
  currentSeniority?: string;
  frontEndSkill?: number;
  backEndSkill?: number;
}
