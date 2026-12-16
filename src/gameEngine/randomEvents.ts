import { COMPANIES } from "../data/companies";
import { JOB_TEMPLATES, type JobTemplate } from "../data/jobs";
import { roundUpToNearestMultiple } from "../utils/roundAuxFunctions";
import { updateRunPeakMetrics } from "./careerLifecycle";
import type { CareerRunState } from "./initialRun";
import type { Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";
import type {
  AppliedRandomEventSummary,
  RandomEventChoice,
  RandomEventChoiceId,
  RandomEventDefinition,
  RandomEventEffect,
  RandomEventHistoryState,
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
): RandomEventChoice {
  return {
    id: choiceId,
    labelKey: `events:deck.${eventId}.choices.${choiceId}.label`,
    previewKey: `events:deck.${eventId}.choices.${choiceId}.preview`,
    outcomeKey: `events:deck.${eventId}.choices.${choiceId}.outcome`,
    effects,
  };
}

function makeEvent(
  id: string,
  category: RandomEventDefinition["category"],
  choiceAEffects: RandomEventEffect,
  choiceBEffects: RandomEventEffect,
  preconditions?: RandomEventDefinition["preconditions"],
): RandomEventDefinition {
  return {
    id,
    category,
    titleKey: `events:deck.${id}.title`,
    promptKey: `events:deck.${id}.prompt`,
    ...(preconditions ? { preconditions } : {}),
    choices: [
      makeChoice(id, "a", choiceAEffects),
      makeChoice(id, "b", choiceBEffects),
    ],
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
    { requiresJob: true },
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
    { requiresJob: true },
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
    { requiresJob: true },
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
    { requiresJob: true },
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
    { maxFocus: 65 },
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
    { requiresCourse: true },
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

export function isRandomEventEligible(
  state: CareerRunState,
  event: RandomEventDefinition,
): boolean {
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
    preconditions.minExperience !== undefined &&
    state.player.experience < preconditions.minExperience
  ) {
    return false;
  }

  return true;
}

export const MIN_WEEKS_BETWEEN_EVENTS = 6;
export const MAX_WEEKS_BETWEEN_EVENTS = 10;
export const RECENT_EVENT_HISTORY_SIZE = 4;

const TRIGGER_CHANCE_BY_WEEKS: Readonly<Record<number, number>> = {
  6: 0.25,
  7: 0.35,
  8: 0.5,
  9: 0.7,
};

export interface RollRandomEventResult {
  triggeredEvent: RandomEventDefinition | null;
  randomEvents: RandomEventHistoryState;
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
  if (state.randomEvents.pendingEvent !== null) {
    return {
      triggeredEvent: null,
      randomEvents: state.randomEvents,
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
    };
  }

  if (triggerChance < 1 && rng() >= triggerChance) {
    return {
      triggeredEvent: null,
      randomEvents: {
        ...state.randomEvents,
        weeksSinceLastEvent: nextWeeksSinceLastEvent,
      },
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

  const roll = Math.max(0, Math.min(0.9999999999, rng()));
  const selectedIndex = Math.floor(roll * candidatePool.length);
  const chosenEvent = candidatePool[selectedIndex];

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
  | "invalid_choice";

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

  const nextState: T = updateRunPeakMetrics(
    {
      ...state,
      player: nextPlayer,
      currentJob: nextCurrentJob,
      currentJobTask: nextCurrentJobTask,
      currentCourseFinalProject: nextCourseProject,
      availableJobs: nextAvailableJobs,
      currentJobSearchTries: nextJobSearchTries,
      randomEvents: {
        ...state.randomEvents,
        pendingEvent: null,
      },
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
    },
  };
}
