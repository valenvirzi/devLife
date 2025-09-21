export interface Course {
  id: string;
  title: string;
  cost: number;
  duration: number;
  progress: number;
  difficulty: number;
  statImpact: {
    mental: number;
    energy: number;
  };
  skillImpact: {
    specializations?: Record<string, number>;
    languages?: Record<string, number>;
    frameworks?: Record<string, number>;
  };
  bought: boolean;
  completed: boolean;
}
