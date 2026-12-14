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

  // Items TODO:
  ownedPassiveItemsIds: string[];
  ownedConsumableItems: Record<string, number>; // { [itemId]: quantity }

  // Relationships TODO:
  acquaintancesIds: string[];
  friendsIds: string[];

  skills: {
    specializations: Record<string, number>;
    // {
    //   frontEnd: number;
    //   backEnd: number;
    //   gameDev: number;
    //   dataScience: number;
    //   teamLead: number;
    //   mobileDev: number;
    //   devOps: number;
    // };

    languages: Record<string, number>;
    //   {
    //     html: number;
    //     css: number;
    //     javaScript: number;
    //     typeScript: number;
    //     sql: number;
    //     python: number;
    //     java: number;
    //     cPlusPlus: number;
    //     cSharp: number;
    //     php: number;
    //     go: number;
    //     rust: number;
    //   };

    frameworks: Record<string, number>;
    //   {
    //     tailwind: number;
    //     react: number;
    //     nextJS: number;
    //     angular: number;
    //     node: number;
    //     django: number;
    //     spring: number;
    //     reactNative: number;
    //     swiftUI: number;
    //     flutter: number;
    //     laravel: number;
    //     dotNet: number;
    //   };
  };
}
