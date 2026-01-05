export interface Task {
  name: string;
  duration: number;
  requiredProgress: number;
  currentProgress: number;
  costPerProgress: number;
  rewardExp: number;
  difficulty: number;
}
