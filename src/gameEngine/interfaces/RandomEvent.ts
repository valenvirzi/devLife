import type { Course } from "./Course";

export type RandomEventCategory =
  | "work"
  | "career"
  | "personal"
  | "market"
  | "stress";

export type RandomEventChoiceId = "a" | "b";

export interface RandomEventPreconditions {
  requiresJob?: boolean;
  requiresUnemployed?: boolean;
  requiresCourse?: boolean;
  requiresActiveJobTask?: boolean;
  minMoney?: number;
  maxFocus?: number;
  minWeek?: number;
  minExperience?: number;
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
}

export interface RandomEventChoice {
  id: RandomEventChoiceId;
  labelKey: string;
  previewKey: string;
  outcomeKey: string;
  effects: RandomEventEffect;
}

export interface RandomEventDefinition {
  id: string;
  category: RandomEventCategory;
  titleKey: string;
  promptKey: string;
  preconditions?: RandomEventPreconditions;
  choices: [RandomEventChoice, RandomEventChoice];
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
}
