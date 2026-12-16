export type JobApplicationStatus = "offered" | "rejected" | "declined";

export interface Job {
  id: string;
  title: string;
  description: string;
  titleKey?: string;
  descriptionKey?: string;
  titleParams?: Record<string, string>;
  seniorityLevel: string;
  company: string;
  salary: number;
  salaryModifier: number;
  duration?: number; // Duration of the contract in weeks, optional
  isRemote: boolean;
  isBookmarked?: boolean;
  applicationStatus?: JobApplicationStatus;

  requirements: {
    minExperience: number;
    minProgrammingSkills?: number;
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
    focus: number; // Change to focus per turn
    energy: number; // Change to energy per turn
    learningSkills?: number; // Passive learning / XP bonus (%)
    softSkills?: number; // Passive soft skills bonus
  };

  // Optional properties for more complex scenarios
  promotions?: string[]; // Array of jobs the player can be promoted into
}

export interface ConversionOffer {
  fromJobTitle: string;
  fromSeniorityLevel: string;
  company: string;
  offeredJob: Job;
  salaryRaise: number;
}
