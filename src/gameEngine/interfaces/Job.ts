export interface Job {
  id: string;
  title: string;
  description: string;
  company: string;
  salary: number;
  duration?: number; // Duration of the contract in weeks, optional
  isRemote: boolean;

  requirements: {
    minExperience: number;
    minProgrammingSkill?: number;
    specializations?: {
      [key: string]: number; // e.g., { frontEnd: 50, backEnd: 30 }
    };
    languages?: {
      [key: string]: number; // e.g., { javaScript: 70, typeScript: 60 }
    };
    frameworks?: {
      [key: string]: number; // e.g., { react: 80 }
    };
  };

  otherApplicants: number;

  // Impact on player's stats while working
  statImpact: {
    health?: number; // Change to physical health per turn
    mental?: number; // Change to mental health per turn
    energy?: number; // Change to energy per turn
    learningSkill?: number; // Passive learning bonus
  };

  // Optional properties for more complex scenarios
  promotions?: string[]; // Array of jobs the player can be promoted into
}
