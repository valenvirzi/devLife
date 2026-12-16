export interface Task {
  name: string;
  nameKey?: string;
  duration: number;
  requiredProgress: number;
  currentProgress: number;
  costPerProgress: number;
  rewardExp: number;
  difficulty: number;
}
