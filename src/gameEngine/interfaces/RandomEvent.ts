import type { Course } from "./Course";

export type RandomEventCategory =
  | "work"
  | "career"
  | "personal"
  | "market"
  | "stress";

export type RandomEventChoiceId = "a" | "b" | "c";

export type RandomEventRarity = "common" | "uncommon" | "rare";

export type RandomEventStatKey =
  | "programmingSkills"
  | "softSkills"
  | "learningSkills"
  | "money"
  | "experience"
  | "level";

export interface RandomEventChoiceRequirement {
  stat: RandomEventStatKey;
  min: number;
}

export interface RandomEventScheduleFollowUp {
  eventId: string;
  delayWeeks: number;
}

export interface RandomEventPreconditions {
  requiresJob?: boolean;
  requiresUnemployed?: boolean;
  requiresCourse?: boolean;
  requiresActiveJobTask?: boolean;
  minMoney?: number;
  maxMoney?: number;
  maxFocus?: number;
  minWeek?: number;
  maxWeek?: number;
  minExperience?: number;
  minSeniority?: string;
  maxSeniority?: string;
}

export interface RandomEventEffect {
  moneyDelta?: number;
  energyDelta?: number;
  focusDelta?: number;
  expDelta?: number;
  programmingSkillsDelta?: number;
  softSkillsDelta?: number;
  learningSkillsDelta?: number;
  skillImpact?: Course["skillImpact"];
  bonusJobOffers?: number;
  resetJobSearchTries?: boolean;
  salaryRaisePercent?: number;
  taskProgressBonus?: number;
  courseProgressBonus?: number;
  scheduleEvent?: RandomEventScheduleFollowUp;
}

export interface RandomEventChoice {
  id: RandomEventChoiceId;
  labelKey: string;
  previewKey: string;
  outcomeKey: string;
  effects: RandomEventEffect;
  requirement?: RandomEventChoiceRequirement;
}

export interface RandomEventDefinition {
  id: string;
  category: RandomEventCategory;
  rarity?: RandomEventRarity;
  isMysterious?: boolean;
  isChainFollowUp?: boolean;
  titleKey: string;
  promptKey: string;
  preconditions?: RandomEventPreconditions;
  choices:
    | [RandomEventChoice, RandomEventChoice]
    | [RandomEventChoice, RandomEventChoice, RandomEventChoice];
}

export interface PendingRandomEvent {
  eventId: string;
  triggeredWeek: number;
}

export interface RandomEventHistoryState {
  weeksSinceLastEvent: number;
  recentEventIds: string[];
  pendingEvent: PendingRandomEvent | null;
}

export interface AppliedRandomEventSummary {
  eventId: string;
  choiceId: RandomEventChoiceId;
  outcomeKey: string;
  moneyDelta: number;
  energyDelta: number;
  focusDelta: number;
  expGained: number;
  levelsGained: number;
  programmingSkillsDelta: number;
  softSkillsDelta: number;
  learningSkillsDelta: number;
  skillsGained: Record<string, number>;
  bonusJobOffersAdded: number;
  jobSearchTriesReset: boolean;
  salaryRaiseAmount: number;
  taskProgressAdded: number;
  courseProgressAdded: number;
  scheduledEventId?: string;
  scheduledDueWeek?: number;
}
