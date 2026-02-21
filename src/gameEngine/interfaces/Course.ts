export interface Course {
  id: string;
  titlePrefix: string;
  category: string;
  tech: string;
  cost: number;
  duration: number;
  difficulty: number;
  statImpact: {
    energy: number;
  };
  skillImpact: {
    specializations?: Record<string, number>;
    languages?: Record<string, number>;
    frameworks?: Record<string, number>;
  };
  rewardExp: number;
}
