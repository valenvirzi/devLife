import { COMPANIES } from "../data/companies";
import { JOB_TEMPLATES, type JobTemplate } from "../data/jobs";
import { roundUpToNearestMultiple } from "../utils/roundAuxFunctions";
import { getSeniorityRank, updateRunPeakMetrics } from "./careerLifecycle";
import { appendRunLogEntry, createEventChoiceLog } from "./runLog";
import type { CareerRunState } from "./initialRun";
import type { Job } from "./interfaces/Job";
import type { ScheduledEvent } from "./interfaces/Persistence";
import type { Player } from "./interfaces/Player";
import type {
  AppliedRandomEventSummary,
  RandomEventChoice,
  RandomEventChoiceId,
  RandomEventChoiceRequirement,
  RandomEventDefinition,
  RandomEventEffect,
  RandomEventHistoryState,
  RandomEventRarity,
  RandomEventStatKey,
} from "./interfaces/RandomEvent";
import { calculateStatImpact } from "./jobsGeneration";
import { applyPerkXpBonus } from "./perks";
import { addExpToPlayer } from "./playerExpFunctions";
import { increasePlayerSkills } from "./playerSkillsFunctions";
import { clampStatValue } from "./playerStatsFunctions";

function makeChoice(
  eventId: string,
  choiceId: RandomEventChoiceId,
  effects: RandomEventEffect,
  requirement?: RandomEventChoiceRequirement,
): RandomEventChoice {
  return {
    id: choiceId,
    labelKey: `events:deck.${eventId}.choices.${choiceId}.label`,
    previewKey: `events:deck.${eventId}.choices.${choiceId}.preview`,
    outcomeKey: `events:deck.${eventId}.choices.${choiceId}.outcome`,
    effects,
    ...(requirement ? { requirement } : {}),
  };
}

interface MakeEventOptions {
  preconditions?: RandomEventDefinition["preconditions"];
  rarity?: RandomEventRarity;
  isMysterious?: boolean;
  isChainFollowUp?: boolean;
  choiceC?: {
    effects: RandomEventEffect;
    requirement?: RandomEventChoiceRequirement;
  };
}

function makeEvent(
  id: string,
  category: RandomEventDefinition["category"],
  choiceAEffects: RandomEventEffect,
  choiceBEffects: RandomEventEffect,
  options?: MakeEventOptions,
): RandomEventDefinition {
  const choiceA = makeChoice(id, "a", choiceAEffects);
  const choiceB = makeChoice(id, "b", choiceBEffects);
  const choices: RandomEventDefinition["choices"] = options?.choiceC
    ? [
        choiceA,
        choiceB,
        makeChoice(
          id,
          "c",
          options.choiceC.effects,
          options.choiceC.requirement,
        ),
      ]
    : [choiceA, choiceB];

  return {
    id,
    category,
    rarity: options?.rarity ?? "common",
    ...(options?.isMysterious ? { isMysterious: true } : {}),
    ...(options?.isChainFollowUp ? { isChainFollowUp: true } : {}),
    titleKey: `events:deck.${id}.title`,
    promptKey: `events:deck.${id}.prompt`,
    ...(options?.preconditions ? { preconditions: options.preconditions } : {}),
    choices,
  };
}

export const RANDOM_EVENTS_DECK: readonly RandomEventDefinition[] = [
  // --- General / Always-Eligible Dev-Life Events (8) ---
  makeEvent(
    "weekend_hackathon",
    "career",
    {
      energyDelta: -30,
      focusDelta: -10,
      expDelta: 180,
      programmingSkillsDelta: 2,
      moneyDelta: 200,
    },
    {
      energyDelta: -10,
      focusDelta: 10,
      expDelta: 60,
      softSkillsDelta: 2,
    },
    {
      rarity: "common",
      choiceC: {
        requirement: { stat: "programmingSkills", min: 35 },
        effects: {
          energyDelta: -20,
          focusDelta: -5,
          expDelta: 220,
          programmingSkillsDelta: 3,
          moneyDelta: 280,
        },
      },
    },
  ),
  makeEvent(
    "recruiter_cold_dm",
    "market",
    {
      energyDelta: -15,
      focusDelta: -5,
      bonusJobOffers: 1,
      resetJobSearchTries: true,
      softSkillsDelta: 1,
    },
    {
      focusDelta: 12,
      expDelta: 40,
    },
    {
      rarity: "common",
      choiceC: {
        requirement: { stat: "softSkills", min: 35 },
        effects: {
          energyDelta: -15,
          bonusJobOffers: 2,
          resetJobSearchTries: true,
          softSkillsDelta: 2,
        },
      },
    },
  ),
  makeEvent(
    "open_source_spotlight",
    "career",
    {
      energyDelta: -20,
      focusDelta: -5,
      expDelta: 140,
      programmingSkillsDelta: 2,
      skillImpact: {
        languages: { javaScript: 5, typeScript: 5 },
      },
      bonusJobOffers: 1,
    },
    {
      focusDelta: 10,
      expDelta: 80,
      softSkillsDelta: 1,
    },
    { rarity: "uncommon" },
  ),
  makeEvent(
    "surprise_laptop_repair",
    "personal",
    {
      moneyDelta: -160,
      energyDelta: 10,
      focusDelta: 10,
    },
    {
      energyDelta: -25,
      focusDelta: -10,
      learningSkillsDelta: 2,
      expDelta: 70,
    },
    { rarity: "common" },
  ),
  makeEvent(
    "tech_meetup_panel",
    "career",
    {
      energyDelta: -15,
      focusDelta: -8,
      softSkillsDelta: 3,
      expDelta: 90,
      bonusJobOffers: 1,
    },
    {
      energyDelta: -5,
      focusDelta: 8,
      learningSkillsDelta: 2,
      expDelta: 50,
    },
    { rarity: "common" },
  ),
  makeEvent(
    "isp_outage_crunch",
    "personal",
    {
      moneyDelta: -45,
      focusDelta: 12,
      expDelta: 80,
    },
    {
      energyDelta: -15,
      focusDelta: -8,
      programmingSkillsDelta: 2,
      skillImpact: {
        languages: { sql: 3 },
      },
    },
    { rarity: "common" },
  ),
  makeEvent(
    "algorithm_study_group",
    "career",
    {
      energyDelta: -20,
      focusDelta: -5,
      programmingSkillsDelta: 2,
      learningSkillsDelta: 2,
      expDelta: 100,
    },
    {
      focusDelta: 15,
      softSkillsDelta: 2,
    },
    { rarity: "common" },
  ),
  makeEvent(
    "freelance_bug_bounty",
    "market",
    {
      energyDelta: -25,
      focusDelta: -10,
      moneyDelta: 220,
      expDelta: 60,
    },
    {
      energyDelta: 15,
      focusDelta: 10,
    },
    { rarity: "common" },
  ),

  // --- Work-Only Events (requiresJob: true) (4) ---
  makeEvent(
    "production_outage",
    "work",
    {
      energyDelta: -30,
      focusDelta: -15,
      moneyDelta: 250,
      expDelta: 160,
      programmingSkillsDelta: 2,
      taskProgressBonus: 25,
    },
    {
      energyDelta: -10,
      focusDelta: 5,
      softSkillsDelta: 1,
      expDelta: 40,
    },
    {
      rarity: "uncommon",
      preconditions: { requiresJob: true },
      choiceC: {
        requirement: { stat: "programmingSkills", min: 45 },
        effects: {
          energyDelta: -18,
          focusDelta: -5,
          moneyDelta: 300,
          expDelta: 200,
          programmingSkillsDelta: 3,
          taskProgressBonus: 35,
        },
      },
    },
  ),
  makeEvent(
    "architecture_review",
    "work",
    {
      energyDelta: -20,
      focusDelta: -10,
      programmingSkillsDelta: 2,
      skillImpact: {
        specializations: { frontEnd: 4, backEnd: 4 },
      },
      expDelta: 120,
    },
    {
      energyDelta: -10,
      focusDelta: 5,
      softSkillsDelta: 3,
      skillImpact: {
        specializations: { teamLead: 3 },
      },
      expDelta: 70,
    },
    { rarity: "uncommon", preconditions: { requiresJob: true } },
  ),
  makeEvent(
    "manager_comp_checkin",
    "work",
    {
      energyDelta: -10,
      focusDelta: -5,
      salaryRaisePercent: 0.05,
      softSkillsDelta: 1,
    },
    {
      energyDelta: 25,
      focusDelta: 25,
    },
    {
      rarity: "rare",
      preconditions: { requiresJob: true },
      choiceC: {
        requirement: { stat: "softSkills", min: 40 },
        effects: {
          energyDelta: -10,
          salaryRaisePercent: 0.08,
          softSkillsDelta: 2,
        },
      },
    },
  ),
  makeEvent(
    "legacy_spaghetti_module",
    "work",
    {
      energyDelta: -25,
      focusDelta: -8,
      learningSkillsDelta: 2,
      expDelta: 130,
      taskProgressBonus: 30,
    },
    {
      energyDelta: -10,
      focusDelta: 8,
      programmingSkillsDelta: 1,
      expDelta: 60,
    },
    { rarity: "common", preconditions: { requiresJob: true } },
  ),

  // --- Stress & Course Context Events (2) ---
  makeEvent(
    "burnout_checkin",
    "stress",
    {
      energyDelta: -15,
      focusDelta: 30,
      softSkillsDelta: 1,
    },
    {
      focusDelta: -10,
      expDelta: 110,
      programmingSkillsDelta: 2,
      moneyDelta: 120,
    },
    { rarity: "common", preconditions: { maxFocus: 65 } },
  ),
  makeEvent(
    "mentor_office_hours",
    "career",
    {
      energyDelta: -15,
      focusDelta: -5,
      courseProgressBonus: 40,
      learningSkillsDelta: 3,
      expDelta: 90,
    },
    {
      focusDelta: 12,
      softSkillsDelta: 2,
      expDelta: 60,
      bonusJobOffers: 1,
    },
    { rarity: "common", preconditions: { requiresCourse: true } },
  ),

  // --- Early-Game Stage Events (6) ---
  makeEvent(
    "bootcamp_scholarship_flyer",
    "career",
    {
      energyDelta: -15,
      learningSkillsDelta: 3,
      programmingSkillsDelta: 2,
      expDelta: 110,
    },
    {
      energyDelta: -5,
      focusDelta: 10,
      softSkillsDelta: 2,
      bonusJobOffers: 1,
    },
    {
      rarity: "common",
      preconditions: { maxWeek: 50, requiresUnemployed: true },
    },
  ),
  makeEvent(
    "ramen_budget_week",
    "personal",
    {
      moneyDelta: 70,
      focusDelta: -8,
      learningSkillsDelta: 1,
    },
    {
      moneyDelta: -45,
      energyDelta: 15,
      focusDelta: 20,
    },
    { rarity: "common", preconditions: { maxWeek: 60, maxMoney: 600 } },
  ),
  makeEvent(
    "first_pr_nitpicks",
    "work",
    {
      energyDelta: -15,
      programmingSkillsDelta: 2,
      expDelta: 100,
      taskProgressBonus: 15,
    },
    {
      energyDelta: -5,
      focusDelta: 10,
      softSkillsDelta: 2,
      expDelta: 50,
    },
    {
      rarity: "common",
      preconditions: { requiresJob: true, maxSeniority: "Junior" },
    },
  ),
  makeEvent(
    "secondhand_monitor_deal",
    "personal",
    {
      moneyDelta: -90,
      focusDelta: 15,
      learningSkillsDelta: 2,
      expDelta: 80,
    },
    {
      energyDelta: 10,
      focusDelta: 5,
    },
    { rarity: "uncommon", preconditions: { maxWeek: 80, minMoney: 90 } },
  ),
  makeEvent(
    "career_fair_booth",
    "market",
    {
      energyDelta: -20,
      bonusJobOffers: 1,
      resetJobSearchTries: true,
      softSkillsDelta: 2,
    },
    {
      energyDelta: -5,
      focusDelta: 10,
      expDelta: 50,
    },
    { rarity: "common", preconditions: { maxWeek: 70 } },
  ),
  makeEvent(
    "coffee_shop_wifi_sprint",
    "personal",
    {
      moneyDelta: -15,
      energyDelta: -15,
      expDelta: 110,
      programmingSkillsDelta: 2,
    },
    {
      moneyDelta: -10,
      focusDelta: 20,
    },
    { rarity: "common", preconditions: { maxWeek: 90 } },
  ),

  // --- Mid-Game Stage Events (6) ---
  makeEvent(
    "team_scope_creep",
    "work",
    {
      energyDelta: -10,
      softSkillsDelta: 2,
      taskProgressBonus: 20,
    },
    {
      energyDelta: -25,
      focusDelta: -12,
      expDelta: 150,
      moneyDelta: 150,
    },
    {
      rarity: "common",
      preconditions: { requiresJob: true, minWeek: 25 },
      choiceC: {
        requirement: { stat: "softSkills", min: 40 },
        effects: {
          energyDelta: -10,
          focusDelta: 10,
          taskProgressBonus: 30,
          softSkillsDelta: 2,
          expDelta: 100,
        },
      },
    },
  ),
  makeEvent(
    "coworker_pair_sos",
    "work",
    {
      energyDelta: -20,
      softSkillsDelta: 3,
      programmingSkillsDelta: 2,
      expDelta: 110,
    },
    {
      energyDelta: -5,
      focusDelta: 10,
      taskProgressBonus: 15,
    },
    { rarity: "common", preconditions: { requiresJob: true, minWeek: 20 } },
  ),
  makeEvent(
    "side_gig_landing_page",
    "market",
    {
      energyDelta: -25,
      focusDelta: -10,
      moneyDelta: 320,
      expDelta: 90,
    },
    {
      focusDelta: 15,
      softSkillsDelta: 2,
      moneyDelta: 60,
    },
    { rarity: "uncommon", preconditions: { minWeek: 20 } },
  ),
  makeEvent(
    "ergonomic_chair_sale",
    "personal",
    {
      moneyDelta: -180,
      energyDelta: 25,
      focusDelta: 25,
    },
    {
      focusDelta: 5,
      expDelta: 40,
    },
    { rarity: "uncommon", preconditions: { minWeek: 30, minMoney: 180 } },
  ),
  makeEvent(
    "mystery_recruiter_envelope",
    "market",
    {
      energyDelta: -15,
      bonusJobOffers: 2,
      expDelta: 120,
    },
    {
      focusDelta: 18,
      expDelta: 60,
    },
    { rarity: "rare", isMysterious: true, preconditions: { minWeek: 25 } },
  ),
  makeEvent(
    "conference_cfp_invite",
    "career",
    {
      energyDelta: -25,
      focusDelta: -10,
      softSkillsDelta: 3,
      expDelta: 220,
      bonusJobOffers: 1,
    },
    {
      energyDelta: -10,
      focusDelta: 15,
      learningSkillsDelta: 2,
      expDelta: 90,
    },
    {
      rarity: "rare",
      preconditions: { minWeek: 35 },
      choiceC: {
        requirement: { stat: "learningSkills", min: 40 },
        effects: {
          energyDelta: -20,
          softSkillsDelta: 3,
          learningSkillsDelta: 3,
          expDelta: 280,
          moneyDelta: 250,
        },
      },
    },
  ),

  // --- Late-Game Stage Events (4) ---
  makeEvent(
    "exec_roadmap_pitch",
    "work",
    {
      energyDelta: -20,
      focusDelta: -10,
      salaryRaisePercent: 0.06,
      expDelta: 200,
      softSkillsDelta: 3,
    },
    {
      energyDelta: -5,
      focusDelta: 12,
      expDelta: 80,
    },
    {
      rarity: "rare",
      preconditions: { requiresJob: true, minSeniority: "Mid-Level" },
      choiceC: {
        requirement: { stat: "softSkills", min: 55 },
        effects: {
          energyDelta: -15,
          salaryRaisePercent: 0.08,
          expDelta: 240,
          softSkillsDelta: 4,
        },
      },
    },
  ),
  makeEvent(
    "headhunter_stealth_startup",
    "market",
    {
      energyDelta: -15,
      focusDelta: -5,
      bonusJobOffers: 2,
      resetJobSearchTries: true,
      expDelta: 160,
    },
    {
      focusDelta: 20,
      expDelta: 100,
    },
    {
      rarity: "rare",
      isMysterious: true,
      preconditions: { minWeek: 70, minSeniority: "Mid-Level" },
    },
  ),
  makeEvent(
    "oncall_midnight_pager",
    "stress",
    {
      energyDelta: -30,
      focusDelta: -18,
      moneyDelta: 350,
      expDelta: 180,
      programmingSkillsDelta: 2,
    },
    {
      energyDelta: -5,
      focusDelta: 15,
      softSkillsDelta: 1,
    },
    { rarity: "uncommon", preconditions: { requiresJob: true, minWeek: 50 } },
  ),
  makeEvent(
    "mentee_promotion_prep",
    "work",
    {
      energyDelta: -20,
      softSkillsDelta: 4,
      expDelta: 200,
      skillImpact: {
        specializations: { teamLead: 5 },
      },
    },
    {
      energyDelta: -5,
      focusDelta: 10,
      softSkillsDelta: 1,
      expDelta: 70,
    },
    {
      rarity: "uncommon",
      preconditions: { requiresJob: true, minSeniority: "Senior" },
    },
  ),

  // --- Two-Step Storyline Chains (4 starters + 4 follow-ups = 8) ---
  makeEvent(
    "chain_side_project_spark",
    "career",
    {
      energyDelta: -25,
      focusDelta: -10,
      expDelta: 100,
      programmingSkillsDelta: 2,
      scheduleEvent: {
        eventId: "chain_side_project_launch",
        delayWeeks: 4,
      },
    },
    {
      focusDelta: 12,
      expDelta: 40,
    },
    { rarity: "uncommon", preconditions: { minWeek: 15 } },
  ),
  makeEvent(
    "chain_side_project_launch",
    "career",
    {
      energyDelta: -20,
      focusDelta: -5,
      moneyDelta: 420,
      expDelta: 220,
      softSkillsDelta: 2,
      bonusJobOffers: 1,
    },
    {
      energyDelta: -10,
      focusDelta: 15,
      expDelta: 180,
      programmingSkillsDelta: 3,
      learningSkillsDelta: 2,
    },
    { rarity: "uncommon", isChainFollowUp: true },
  ),
  makeEvent(
    "chain_tech_blog_draft",
    "career",
    {
      energyDelta: -20,
      focusDelta: -5,
      expDelta: 110,
      learningSkillsDelta: 2,
      scheduleEvent: {
        eventId: "chain_tech_blog_viral",
        delayWeeks: 3,
      },
    },
    {
      focusDelta: 10,
      expDelta: 50,
      learningSkillsDelta: 1,
    },
    { rarity: "common", preconditions: { minWeek: 10 } },
  ),
  makeEvent(
    "chain_tech_blog_viral",
    "market",
    {
      energyDelta: -15,
      moneyDelta: 300,
      softSkillsDelta: 2,
      bonusJobOffers: 1,
      expDelta: 140,
    },
    {
      focusDelta: 22,
      expDelta: 80,
    },
    { rarity: "uncommon", isChainFollowUp: true },
  ),
  makeEvent(
    "chain_burnout_boundary",
    "stress",
    {
      energyDelta: -5,
      focusDelta: 20,
      softSkillsDelta: 2,
      scheduleEvent: {
        eventId: "chain_burnout_payoff",
        delayWeeks: 4,
      },
    },
    {
      energyDelta: -20,
      focusDelta: -12,
      moneyDelta: 180,
      expDelta: 130,
    },
    { rarity: "uncommon", preconditions: { maxFocus: 70, minWeek: 20 } },
  ),
  makeEvent(
    "chain_burnout_payoff",
    "stress",
    {
      energyDelta: 15,
      focusDelta: 25,
      softSkillsDelta: 3,
      expDelta: 150,
    },
    {
      energyDelta: 25,
      focusDelta: 30,
      expDelta: 80,
    },
    { rarity: "uncommon", isChainFollowUp: true },
  ),
  makeEvent(
    "chain_mystery_audit_lead",
    "market",
    {
      energyDelta: -20,
      focusDelta: -8,
      expDelta: 100,
      programmingSkillsDelta: 2,
      scheduleEvent: {
        eventId: "chain_mystery_audit_payout",
        delayWeeks: 5,
      },
    },
    {
      focusDelta: 15,
      expDelta: 40,
    },
    { rarity: "rare", isMysterious: true, preconditions: { minWeek: 30 } },
  ),
  makeEvent(
    "chain_mystery_audit_payout",
    "market",
    {
      energyDelta: -10,
      moneyDelta: 500,
      expDelta: 240,
      programmingSkillsDelta: 3,
    },
    {
      focusDelta: 15,
      expDelta: 180,
      bonusJobOffers: 2,
      softSkillsDelta: 2,
    },
    { rarity: "rare", isChainFollowUp: true },
  ),
];

const RANDOM_EVENTS_BY_ID = new Map<string, RandomEventDefinition>(
  RANDOM_EVENTS_DECK.map((event) => [event.id, event]),
);

export function createInitialRandomEventState(): RandomEventHistoryState {
  return {
    weeksSinceLastEvent: 0,
    recentEventIds: [],
    pendingEvent: null,
  };
}

export function getRandomEventById(
  eventId: string,
): RandomEventDefinition | undefined {
  return RANDOM_EVENTS_BY_ID.get(eventId);
}

export const RANDOM_EVENT_RARITY_WEIGHTS: Readonly<
  Record<RandomEventRarity, number>
> = {
  common: 60,
  uncommon: 30,
  rare: 10,
};

export function getPlayerStatForEventRequirement(
  player: Player,
  stat: RandomEventStatKey,
): number {
  switch (stat) {
    case "programmingSkills":
      return player.programmingSkills;
    case "softSkills":
      return player.softSkills;
    case "learningSkills":
      return player.learningSkills;
    case "money":
      return player.money;
    case "experience":
      return player.experience;
    case "level":
      return player.level;
  }
}

export function isRandomEventChoiceAvailable(
  state: CareerRunState,
  choice: RandomEventChoice,
): boolean {
  if (!choice.requirement) {
    return true;
  }
  return (
    getPlayerStatForEventRequirement(state.player, choice.requirement.stat) >=
    choice.requirement.min
  );
}

export function isRandomEventEligible(
  state: CareerRunState,
  event: RandomEventDefinition,
): boolean {
  if (event.isChainFollowUp) {
    return false;
  }

  const preconditions = event.preconditions;
  if (!preconditions) {
    return true;
  }

  if (preconditions.requiresJob && !state.currentJob) {
    return false;
  }
  if (preconditions.requiresUnemployed && state.currentJob !== null) {
    return false;
  }
  if (preconditions.requiresCourse && !state.currentCourse) {
    return false;
  }
  if (preconditions.requiresActiveJobTask && !state.currentJobTask) {
    return false;
  }
  if (
    preconditions.minMoney !== undefined &&
    state.player.money < preconditions.minMoney
  ) {
    return false;
  }
  if (
    preconditions.maxMoney !== undefined &&
    state.player.money > preconditions.maxMoney
  ) {
    return false;
  }
  if (
    preconditions.maxFocus !== undefined &&
    state.player.currentFocus > preconditions.maxFocus
  ) {
    return false;
  }
  if (
    preconditions.minWeek !== undefined &&
    state.currentWeek < preconditions.minWeek
  ) {
    return false;
  }
  if (
    preconditions.maxWeek !== undefined &&
    state.currentWeek > preconditions.maxWeek
  ) {
    return false;
  }
  if (
    preconditions.minExperience !== undefined &&
    state.player.experience < preconditions.minExperience
  ) {
    return false;
  }
  if (preconditions.minSeniority !== undefined) {
    if (!state.currentJob) {
      return false;
    }
    if (
      getSeniorityRank(state.currentJob.seniorityLevel) <
      getSeniorityRank(preconditions.minSeniority)
    ) {
      return false;
    }
  }
  if (preconditions.maxSeniority !== undefined && state.currentJob) {
    if (
      getSeniorityRank(state.currentJob.seniorityLevel) >
      getSeniorityRank(preconditions.maxSeniority)
    ) {
      return false;
    }
  }

  return true;
}

export const MIN_WEEKS_BETWEEN_EVENTS = 6;
export const MAX_WEEKS_BETWEEN_EVENTS = 10;
export const RECENT_EVENT_HISTORY_SIZE = 14;

const TRIGGER_CHANCE_BY_WEEKS: Readonly<Record<number, number>> = {
  6: 0.25,
  7: 0.35,
  8: 0.5,
  9: 0.7,
};

export interface RollRandomEventResult {
  triggeredEvent: RandomEventDefinition | null;
  randomEvents: RandomEventHistoryState;
  scheduledEvents: ScheduledEvent[];
}

export function selectWeightedRandomEvent(
  candidates: readonly RandomEventDefinition[],
  rng: () => number = Math.random,
): RandomEventDefinition {
  const totalWeight = candidates.reduce((sum, event) => {
    const rarity = event.rarity ?? "common";
    return sum + RANDOM_EVENT_RARITY_WEIGHTS[rarity];
  }, 0);

  const roll = Math.max(0, Math.min(0.9999999999, rng())) * totalWeight;
  let cumulative = 0;
  for (const event of candidates) {
    const rarity = event.rarity ?? "common";
    cumulative += RANDOM_EVENT_RARITY_WEIGHTS[rarity];
    if (roll < cumulative) {
      return event;
    }
  }
  return candidates[candidates.length - 1];
}

export function getRandomEventTriggerChance(
  weeksSinceLastEvent: number,
): number {
  if (weeksSinceLastEvent < MIN_WEEKS_BETWEEN_EVENTS) {
    return 0;
  }
  if (weeksSinceLastEvent >= MAX_WEEKS_BETWEEN_EVENTS) {
    return 1;
  }
  return TRIGGER_CHANCE_BY_WEEKS[weeksSinceLastEvent] ?? 0.5;
}

export function getEligibleRandomEvents(
  state: CareerRunState,
  deck: readonly RandomEventDefinition[] = RANDOM_EVENTS_DECK,
): RandomEventDefinition[] {
  return deck.filter((event) => isRandomEventEligible(state, event));
}

export function rollRandomEventForWeek(
  state: CareerRunState,
  nextWeek: number,
  rng: () => number = Math.random,
  deck: readonly RandomEventDefinition[] = RANDOM_EVENTS_DECK,
): RollRandomEventResult {
  const currentScheduled = state.scheduledEvents ?? [];

  if (state.randomEvents.pendingEvent !== null) {
    return {
      triggeredEvent: null,
      randomEvents: state.randomEvents,
      scheduledEvents: currentScheduled,
    };
  }

  // Check for due scheduled chain follow-up events first
  const dueIndex = currentScheduled.findIndex((entry) => {
    if (entry.dueWeek > nextWeek) return false;
    const def =
      deck === RANDOM_EVENTS_DECK
        ? getRandomEventById(entry.eventId)
        : deck.find((event) => event.id === entry.eventId);
    return Boolean(def);
  });

  if (dueIndex !== -1) {
    const dueEntry = currentScheduled[dueIndex];
    const scheduledEventDef = (
      deck === RANDOM_EVENTS_DECK
        ? getRandomEventById(dueEntry.eventId)
        : deck.find((event) => event.id === dueEntry.eventId)
    )!;
    const remainingScheduled = currentScheduled.filter(
      (_, idx) => idx !== dueIndex,
    );

    return {
      triggeredEvent: scheduledEventDef,
      randomEvents: {
        weeksSinceLastEvent: 0,
        recentEventIds: state.randomEvents.recentEventIds,
        pendingEvent: {
          eventId: scheduledEventDef.id,
          triggeredWeek: nextWeek,
        },
      },
      scheduledEvents: remainingScheduled,
    };
  }

  const nextWeeksSinceLastEvent = state.randomEvents.weeksSinceLastEvent + 1;
  const triggerChance = getRandomEventTriggerChance(nextWeeksSinceLastEvent);

  if (triggerChance <= 0) {
    return {
      triggeredEvent: null,
      randomEvents: {
        ...state.randomEvents,
        weeksSinceLastEvent: nextWeeksSinceLastEvent,
      },
      scheduledEvents: currentScheduled,
    };
  }

  const eligible = getEligibleRandomEvents(state, deck);
  if (eligible.length === 0) {
    return {
      triggeredEvent: null,
      randomEvents: {
        ...state.randomEvents,
        weeksSinceLastEvent: nextWeeksSinceLastEvent,
      },
      scheduledEvents: currentScheduled,
    };
  }

  if (triggerChance < 1 && rng() >= triggerChance) {
    return {
      triggeredEvent: null,
      randomEvents: {
        ...state.randomEvents,
        weeksSinceLastEvent: nextWeeksSinceLastEvent,
      },
      scheduledEvents: currentScheduled,
    };
  }

  const recentSet = new Set(state.randomEvents.recentEventIds);
  let candidatePool = eligible.filter((event) => !recentSet.has(event.id));

  if (candidatePool.length === 0) {
    const mostRecentId = state.randomEvents.recentEventIds[0];
    candidatePool = mostRecentId
      ? eligible.filter((event) => event.id !== mostRecentId)
      : eligible;
  }

  if (candidatePool.length === 0) {
    candidatePool = eligible;
  }

  const chosenEvent = selectWeightedRandomEvent(candidatePool, rng);

  const nextRecentIds = [
    chosenEvent.id,
    ...state.randomEvents.recentEventIds.filter((id) => id !== chosenEvent.id),
  ].slice(0, RECENT_EVENT_HISTORY_SIZE);

  return {
    triggeredEvent: chosenEvent,
    randomEvents: {
      weeksSinceLastEvent: 0,
      recentEventIds: nextRecentIds,
      pendingEvent: {
        eventId: chosenEvent.id,
        triggeredWeek: nextWeek,
      },
    },
    scheduledEvents: currentScheduled,
  };
}

function pickBestFitTemplates(player: Player): JobTemplate[] {
  const scored = JOB_TEMPLATES.map((template) => {
    let score = 0;
    let totalChecks = 0;

    const minExp = template.baseRequirements.minExperience;
    score +=
      minExp <= 0 ? 100 : Math.min(100, (player.experience / minExp) * 100);
    totalChecks += 1;

    for (const [spec, req] of Object.entries(
      template.baseRequirements.specializations,
    )) {
      if (req <= 0) continue;
      score += Math.min(100, ((player.skills.specializations[spec] ?? 0) / req) * 100);
      totalChecks += 1;
    }

    for (const [lang, req] of Object.entries(
      template.baseRequirements.languages,
    )) {
      if (req <= 0) continue;
      score += Math.min(100, ((player.skills.languages[lang] ?? 0) / req) * 100);
      totalChecks += 1;
    }

    for (const [fw, req] of Object.entries(
      template.baseRequirements.frameworks,
    )) {
      if (req <= 0) continue;
      score += Math.min(100, ((player.skills.frameworks[fw] ?? 0) / req) * 100);
      totalChecks += 1;
    }

    return {
      template,
      averageScore: totalChecks > 0 ? score / totalChecks : 0,
    };
  });

  scored.sort((a, b) => b.averageScore - a.averageScore);
  return scored.map((entry) => entry.template);
}

function generateEventJobOffers(
  player: Player,
  existingJobs: readonly Job[],
  currentJobId: string | undefined,
  count: number,
  rng: () => number,
): Job[] {
  if (count <= 0) return [];

  const takenIds = new Set<string>(existingJobs.map((job) => job.id));
  if (currentJobId) {
    takenIds.add(currentJobId);
  }

  const rankedTemplates = pickBestFitTemplates(player);
  const topPoolSize = Math.min(6, rankedTemplates.length);
  const generated: Job[] = [];

  for (let i = 0; i < count; i++) {
    let created: Job | null = null;

    // Try randomized top-fit templates + companies first
    for (let attempt = 0; attempt < 24 && !created; attempt++) {
      const templatePool =
        attempt < 12 ? rankedTemplates.slice(0, topPoolSize) : rankedTemplates;
      const tIdx = Math.min(
        templatePool.length - 1,
        Math.floor(Math.max(0, rng()) * templatePool.length),
      );
      const cIdx = Math.min(
        COMPANIES.length - 1,
        Math.floor(Math.max(0, rng()) * COMPANIES.length),
      );
      const template = templatePool[tIdx];
      const company = COMPANIES[cIdx];
      const jobId = `${template.id}-${company.id}`;

      if (takenIds.has(jobId)) {
        continue;
      }

      const isRemote = rng() > 0.5;
      const applicantsModifier = isRemote ? 1.2 : 1;
      const otherApplicants = Math.floor(
        template.otherApplicants * company.prestige * applicantsModifier,
      );

      created = {
        id: jobId,
        title: template.title,
        description: template.description,
        titleKey: template.titleKey,
        descriptionKey: template.descriptionKey,
        titleParams: template.titleParams,
        seniorityLevel: template.seniorityLevel,
        company: company.name,
        salary: roundUpToNearestMultiple(
          template.baseSalary * company.salaryModifier,
          10,
        ),
        salaryModifier: company.salaryModifier,
        duration: template.duration,
        isRemote,
        isBookmarked: false,
        requirements: template.baseRequirements,
        otherApplicants,
        statImpact: calculateStatImpact(template, company, isRemote),
        promotions: template.basePromotions,
      };
      takenIds.add(jobId);
    }

    // Deterministic fallback sweep so a unique offer is still found if space exists
    if (!created) {
      outer: for (const template of rankedTemplates) {
        for (const company of COMPANIES) {
          const jobId = `${template.id}-${company.id}`;
          if (takenIds.has(jobId)) continue;
          const isRemote = rng() > 0.5;
          const applicantsModifier = isRemote ? 1.2 : 1;
          created = {
            id: jobId,
            title: template.title,
            description: template.description,
            titleKey: template.titleKey,
            descriptionKey: template.descriptionKey,
            titleParams: template.titleParams,
            seniorityLevel: template.seniorityLevel,
            company: company.name,
            salary: roundUpToNearestMultiple(
              template.baseSalary * company.salaryModifier,
              10,
            ),
            salaryModifier: company.salaryModifier,
            duration: template.duration,
            isRemote,
            isBookmarked: false,
            requirements: template.baseRequirements,
            otherApplicants: Math.floor(
              template.otherApplicants * company.prestige * applicantsModifier,
            ),
            statImpact: calculateStatImpact(template, company, isRemote),
            promotions: template.basePromotions,
          };
          takenIds.add(jobId);
          break outer;
        }
      }
    }

    if (created) {
      generated.push(created);
    }
  }

  return generated;
}

export type ResolveRandomEventErrorCode =
  | "no_pending_event"
  | "unknown_event"
  | "invalid_choice"
  | "choice_locked";

export type ResolveRandomEventResult<T extends CareerRunState = CareerRunState> =
  | { ok: true; state: T; summary: AppliedRandomEventSummary }
  | { ok: false; error: ResolveRandomEventErrorCode };

export function resolveRandomEventChoice<T extends CareerRunState>(
  state: T,
  choiceId: RandomEventChoiceId,
  rng: () => number = Math.random,
  deck: readonly RandomEventDefinition[] = RANDOM_EVENTS_DECK,
): ResolveRandomEventResult<T> {
  const pending = state.randomEvents.pendingEvent;
  if (!pending) {
    return { ok: false, error: "no_pending_event" };
  }

  const eventDef =
    deck === RANDOM_EVENTS_DECK
      ? getRandomEventById(pending.eventId)
      : deck.find((event) => event.id === pending.eventId);

  if (!eventDef) {
    return { ok: false, error: "unknown_event" };
  }

  const choice = eventDef.choices.find((item) => item.id === choiceId);
  if (!choice) {
    return { ok: false, error: "invalid_choice" };
  }

  if (!isRandomEventChoiceAvailable(state, choice)) {
    return { ok: false, error: "choice_locked" };
  }

  const { effects } = choice;
  const { player } = state;

  const moneyDelta = effects.moneyDelta ?? 0;
  const nextMoney = player.money + moneyDelta;

  const nextEnergy = clampStatValue(
    player.currentEnergy + (effects.energyDelta ?? 0),
    player.energyMax,
  );
  const actualEnergyDelta = nextEnergy - player.currentEnergy;

  const nextFocus = clampStatValue(
    player.currentFocus + (effects.focusDelta ?? 0),
    player.focusMax,
  );
  const actualFocusDelta = nextFocus - player.currentFocus;

  const baseExpGained = Math.max(0, effects.expDelta ?? 0);
  const expGained =
    baseExpGained > 0 ? applyPerkXpBonus(player, baseExpGained) : 0;
  const xpUpdate = expGained > 0 ? addExpToPlayer(player, expGained) : {};
  const nextLevel = xpUpdate.level ?? player.level;
  const nextXp = xpUpdate.currentXp ?? player.currentXp;
  const levelsGained = Math.max(0, nextLevel - player.level);
  const nextPendingUpgrades =
    xpUpdate.pendingUpgrades ?? player.pendingUpgrades + levelsGained;

  const nextProgrammingSkills = Math.max(
    0,
    player.programmingSkills + (effects.programmingSkillsDelta ?? 0),
  );
  const actualProgrammingDelta = nextProgrammingSkills - player.programmingSkills;

  const nextSoftSkills = Math.max(
    0,
    player.softSkills + (effects.softSkillsDelta ?? 0),
  );
  const actualSoftSkillsDelta = nextSoftSkills - player.softSkills;

  const nextLearningSkills = Math.max(
    0,
    player.learningSkills + (effects.learningSkillsDelta ?? 0),
  );
  const actualLearningDelta = nextLearningSkills - player.learningSkills;

  const nextSkills = effects.skillImpact
    ? increasePlayerSkills(player, effects.skillImpact)
    : player.skills;

  const skillsGained: Record<string, number> = {};
  if (effects.skillImpact) {
    for (const category of [
      "languages",
      "frameworks",
      "specializations",
    ] as const) {
      const impactMap = effects.skillImpact[category];
      if (!impactMap) continue;
      for (const [skillKey, delta] of Object.entries(impactMap)) {
        if (delta !== 0) {
          skillsGained[skillKey] = (skillsGained[skillKey] ?? 0) + delta;
        }
      }
    }
  }

  let nextCurrentJob = state.currentJob;
  let salaryRaiseAmount = 0;
  if (effects.salaryRaisePercent && state.currentJob) {
    salaryRaiseAmount = Math.max(
      10,
      Math.round(state.currentJob.salary * effects.salaryRaisePercent),
    );
    nextCurrentJob = {
      ...state.currentJob,
      salary: state.currentJob.salary + salaryRaiseAmount,
    };
  }

  let nextCurrentJobTask = state.currentJobTask;
  let taskProgressAdded = 0;
  if (effects.taskProgressBonus && state.currentJobTask) {
    const updatedProgress = Math.min(
      state.currentJobTask.requiredProgress,
      state.currentJobTask.currentProgress + effects.taskProgressBonus,
    );
    taskProgressAdded = updatedProgress - state.currentJobTask.currentProgress;
    nextCurrentJobTask = {
      ...state.currentJobTask,
      currentProgress: updatedProgress,
    };
  }

  let nextCourseProject = state.currentCourseFinalProject;
  let courseProgressAdded = 0;
  if (effects.courseProgressBonus && state.currentCourseFinalProject) {
    const updatedProgress = Math.min(
      state.currentCourseFinalProject.requiredProgress,
      state.currentCourseFinalProject.currentProgress +
        effects.courseProgressBonus,
    );
    courseProgressAdded =
      updatedProgress - state.currentCourseFinalProject.currentProgress;
    nextCourseProject = {
      ...state.currentCourseFinalProject,
      currentProgress: updatedProgress,
    };
  }

  const nextPlayer: Player = {
    ...player,
    money: nextMoney,
    currentEnergy: nextEnergy,
    currentFocus: nextFocus,
    level: nextLevel,
    currentXp: nextXp,
    pendingUpgrades: nextPendingUpgrades,
    programmingSkills: nextProgrammingSkills,
    softSkills: nextSoftSkills,
    learningSkills: nextLearningSkills,
    skills: nextSkills,
  };

  const bonusOffers =
    effects.bonusJobOffers && effects.bonusJobOffers > 0
      ? generateEventJobOffers(
          nextPlayer,
          state.availableJobs,
          nextCurrentJob?.id,
          effects.bonusJobOffers,
          rng,
        )
      : [];

  const nextAvailableJobs =
    bonusOffers.length > 0
      ? [...state.availableJobs, ...bonusOffers]
      : state.availableJobs;

  const jobSearchTriesReset = Boolean(effects.resetJobSearchTries);
  const nextJobSearchTries = jobSearchTriesReset
    ? 0
    : state.currentJobSearchTries;

  const currentScheduled = state.scheduledEvents ?? [];
  let nextScheduledEvents = currentScheduled;
  let scheduledEventId: string | undefined;
  let scheduledDueWeek: number | undefined;
  if (effects.scheduleEvent) {
    scheduledEventId = effects.scheduleEvent.eventId;
    scheduledDueWeek = state.currentWeek + effects.scheduleEvent.delayWeeks;
    nextScheduledEvents = [
      ...currentScheduled.filter((entry) => entry.eventId !== scheduledEventId),
      { eventId: scheduledEventId, dueWeek: scheduledDueWeek },
    ];
  }

  const nextState: T = updateRunPeakMetrics(
    {
      ...state,
      player: nextPlayer,
      currentJob: nextCurrentJob,
      currentJobTask: nextCurrentJobTask,
      currentCourseFinalProject: nextCourseProject,
      availableJobs: nextAvailableJobs,
      currentJobSearchTries: nextJobSearchTries,
      scheduledEvents: nextScheduledEvents,
      randomEvents: {
        ...state.randomEvents,
        pendingEvent: null,
      },
      runLog: appendRunLogEntry(
        state.runLog,
        createEventChoiceLog(state.currentWeek, {
          eventId: eventDef.id,
          choiceId,
        }),
      ),
    },
    nextCurrentJob,
  );

  return {
    ok: true,
    state: nextState,
    summary: {
      eventId: eventDef.id,
      choiceId,
      outcomeKey: choice.outcomeKey,
      moneyDelta,
      energyDelta: actualEnergyDelta,
      focusDelta: actualFocusDelta,
      expGained,
      levelsGained,
      programmingSkillsDelta: actualProgrammingDelta,
      softSkillsDelta: actualSoftSkillsDelta,
      learningSkillsDelta: actualLearningDelta,
      skillsGained,
      bonusJobOffersAdded: bonusOffers.length,
      jobSearchTriesReset,
      salaryRaiseAmount,
      taskProgressAdded,
      courseProgressAdded,
      ...(scheduledEventId !== undefined
        ? { scheduledEventId, scheduledDueWeek }
        : {}),
    },
  };
}
