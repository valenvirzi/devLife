export interface Player {
  name: string;
  age: number;
  money: number;
  level: number;
  currentXp: number;
  pendingUpgrades: number;
  acquiredPerks: string[];

  // Base stats
  // Current stats
  currentFocus: number;
  currentEnergy: number;
  // Max stats
  focusMax: number;
  energyMax: number;
  // Recovery stats
  focusRecovery: number;
  energyRecovery: number;

  // Skills
  learningSkills: number; // learning rate bonus
  programmingSkills: number;
  softSkills: number;

  // Job Search
  maxJobSearchTries: number;
  maxJobSearchResults: number;
  goodFitChance: number;
  jobExpirationReductionFactor: number;
  bookmarkedJobsLimit: number;

  // Job
  experience: number;
  currentJobTenure: number | undefined; // How long the player has been in this job (in weeks)

  // Courses
  boughtCoursesIds: string[];
  completedCoursesIds: string[];

  // Items
  ownedPassiveItemsIds: string[];
  ownedConsumableItems: Record<string, number>; // { [itemId]: quantity }

  skills: {
    specializations: Record<string, number>;
    languages: Record<string, number>;
    frameworks: Record<string, number>;
  };
}
