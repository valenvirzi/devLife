import { getSeniorityRank } from "../gameEngine/careerLifecycle";
import {
  COURSES,
  FREE_COURSES,
} from "../gameEngine/coursesGeneration";
import { DECOMPRESS_ENERGY_COST } from "../gameEngine/decompress";
import type { CareerRunState } from "../gameEngine/initialRun";
import type { CareerGoalId } from "../gameEngine/interfaces/CareerGoal";
import type { Course } from "../gameEngine/interfaces/Course";
import type { PassiveItem } from "../gameEngine/interfaces/Item";
import type { Job } from "../gameEngine/interfaces/Job";
import type { PerkDefinition } from "../gameEngine/interfaces/Perk";
import type {
  RandomEventChoiceId,
  RandomEventDefinition,
  RandomEventEffect,
} from "../gameEngine/interfaces/RandomEvent";
import { isCourseAvailable } from "../gameEngine/isCourseAvailable";
import { getFreeCourseTier } from "../gameEngine/runSetup";
import { ALL_ITEMS } from "../gameEngine/itemsGeneration";
import { calculateJobApplicationOdds } from "../gameEngine/jobApplications";
import { evaluatePromotionReadiness } from "../gameEngine/jobEngine";
import { getEffectiveWorkEnergyCost } from "../gameEngine/perks";
import { getActiveLifestyleItem } from "../gameEngine/shopEngine";
import type { Rng } from "./rng";
import type { SimStrategyId } from "./types";

export interface StrategyContext {
  rng: Rng;
  goal: CareerGoalId;
  focusedSessionChance: number;
  actionsThisWeek: number;
}

export type SimAction =
  | { type: "resolveEvent"; choice: RandomEventChoiceId }
  | { type: "openPerkDraft" }
  | { type: "selectPerk"; perkId: string }
  | { type: "searchJobs" }
  | { type: "applyToJob"; jobId: string }
  | { type: "acceptJobOffer"; jobId: string }
  | { type: "requestPromotion" }
  | { type: "acceptConversionOffer" }
  | { type: "workJobTask" }
  | { type: "claimJobTask" }
  | { type: "enrollInCourse"; courseId: string }
  | { type: "workFinalProject" }
  | { type: "claimCourse" }
  | { type: "decompress" }
  | { type: "buyItem"; itemId: string };

export interface SimStrategy {
  id: SimStrategyId;
  nextAction: (state: CareerRunState, ctx: StrategyContext) => SimAction | null;
  pickPerk: (draft: readonly PerkDefinition[], ctx: StrategyContext) => string;
  pickEventChoice: (
    event: RandomEventDefinition,
    ctx: StrategyContext,
  ) => RandomEventChoiceId;
}

const ALL_COURSES: readonly Course[] = [
  ...Object.values(COURSES.languagesCourses).flat(),
  ...Object.values(COURSES.frameworksCourses).flat(),
  ...Object.values(COURSES.specializationsCourses).flat(),
  ...Object.values(FREE_COURSES.languagesCourses).flat(),
  ...Object.values(FREE_COURSES.frameworksCourses).flat(),
  ...Object.values(FREE_COURSES.specializationsCourses).flat(),
];

const LIFESTYLE_SLOTS = ["housing", "commute"] as const;

export const WEIGHTED_PERK_PRIORITY: Readonly<Record<string, number>> = {
  deep_reserves: 5.1,
  iron_will: 4.8,
  second_wind: 5.4,
  zen_routine: 4.9,
  code_craftsman: 5.5,
  workaholic: 5.25,
  tunnel_vision: 5.2,
  polymath_mind: 5.1,
  mentor: 5.3,
  deep_decompress: 4.9,
  relentless_hunter: 4.9,
  wide_net: 4.9,
  curated_feed: 4.9,
  pipeline_pro: 4.8,
  referral_network: 5.2,
  headhunter_magnet: 5.1,
  scholarship_grant: 5.2,
  lucky_break: 5.1,
  negotiator: 5.4,
  flow_state: 5.5,
  side_hustle: 5.2,
  stress_buffer: 4.9,
  fast_learner: 4.95,
  salary_savvy: 5.3,
  frugal_living: 5.2,
  crunch_habit: 5.15,
};

export function getCourseById(courseId: string): Course | undefined {
  return ALL_COURSES.find((course) => course.id === courseId);
}

function pickHighestWeightPerk(
  draft: readonly PerkDefinition[],
  rng: Rng,
): string {
  let best = draft[0];
  let bestScore = -Infinity;
  for (const perk of draft) {
    const score = (WEIGHTED_PERK_PRIORITY[perk.id] ?? 1) + rng() * 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = perk;
    }
  }
  return best.id;
}

type EffectLean = "money" | "learning" | "energy" | "balanced" | "random";

function scoreEffects(
  effects: RandomEventEffect,
  goal: CareerGoalId,
  lean: EffectLean,
  rng: Rng,
): number {
  if (lean === "random") {
    return rng();
  }

  const moneyWeight =
    lean === "money" ? 1.2 : goal === "financial_freedom" ? 1 : 0.4;
  const energyWeight = lean === "energy" ? 8 : 2.5;
  const learningWeight = lean === "learning" ? 6 : 1.5;
  const focusWeight = lean === "energy" ? 2 : 4;

  const skillDelta =
    (effects.programmingSkillsDelta ?? 0) +
    (effects.softSkillsDelta ?? 0) +
    (effects.learningSkillsDelta ?? 0) +
    (effects.skillImpact?.specializations
      ? Object.values(effects.skillImpact.specializations).reduce(
          (sum, value) => sum + value,
          0,
        )
      : 0);

  return (
    (effects.moneyDelta ?? 0) * moneyWeight * 0.01 +
    (effects.energyDelta ?? 0) * energyWeight * 0.1 +
    (effects.focusDelta ?? 0) * focusWeight * 0.1 +
    (effects.expDelta ?? 0) * 0.02 +
    skillDelta * learningWeight +
    (effects.taskProgressBonus ?? 0) * 0.15 +
    (effects.courseProgressBonus ?? 0) * 0.15 +
    (effects.bonusJobOffers ?? 0) * (lean === "money" ? 6 : 3) +
    (effects.salaryRaisePercent ? 10 : 0)
  );
}

function pickEffectChoice(
  event: RandomEventDefinition,
  ctx: StrategyContext,
  lean: EffectLean,
): RandomEventChoiceId {
  const [a, b] = event.choices;
  const scoreA = scoreEffects(a.effects, ctx.goal, lean, ctx.rng);
  const scoreB = scoreEffects(b.effects, ctx.goal, lean, ctx.rng);
  return scoreB > scoreA ? "b" : "a";
}

/**
 * A competent player changes employer only for a higher seniority rank; raises
 * at the same rank come from Promotions. Churning employers for +20% resets
 * tenure and makes the Promotion and Conversion Offer paths unmeasurable.
 */
function isJobUpgrade(current: Job | null, candidate: Job): boolean {
  if (!current) return true;
  return (
    getSeniorityRank(candidate.seniorityLevel) >
    getSeniorityRank(current.seniorityLevel)
  );
}

/**
 * Polyglot needs both specializations at the target; Job Tasks only train the
 * job's own track, so a competent Polyglot prefers jobs on its weaker one.
 */
function polyglotTrackBonus(
  state: CareerRunState,
  job: Job,
  goal?: CareerGoalId,
): number {
  if (goal !== "full_stack_polyglot") return 0;
  const frontEnd = state.player.skills.specializations.frontEnd ?? 0;
  const backEnd = state.player.skills.specializations.backEnd ?? 0;
  const weaker = frontEnd <= backEnd ? "frontEnd" : "backEnd";
  return (job.requirements.specializations?.[weaker] ?? 0) > 0 ? 25 : 0;
}

/**
 * Best hire chance among offers that are an upgrade. `requireSalary` drops the
 * $0 Intern trap (defect B1) for competent/scholar play.
 */
function getBestHireCandidate(
  state: CareerRunState,
  requireUpgrade: boolean,
  requireSalary: boolean,
  goal?: CareerGoalId,
): Job | null {
  let best: Job | null = null;
  let bestChance = -1;
  for (const job of state.availableJobs) {
    if (job.applicationStatus) continue;
    const trackBonus = polyglotTrackBonus(state, job, goal);
    const sideStep =
      trackBonus > 0 &&
      state.currentJob !== null &&
      getSeniorityRank(job.seniorityLevel) >=
        getSeniorityRank(state.currentJob.seniorityLevel) &&
      (state.currentJob.requirements.specializations?.[
        (state.player.skills.specializations.frontEnd ?? 0) <=
        (state.player.skills.specializations.backEnd ?? 0)
          ? "frontEnd"
          : "backEnd"
      ] ?? 0) === 0;
    if (requireUpgrade && !isJobUpgrade(state.currentJob, job) && !sideStep)
      continue;
    if (requireSalary && job.salary <= 0) continue;
    const odds = calculateJobApplicationOdds(
      state.player,
      job,
      state.activeModifiers,
    );
    const score = odds.hireChancePercent + trackBonus;
    if (score > bestChance) {
      bestChance = score;
      best = job;
    }
  }
  return best;
}

function getPendingOfferedJob(state: CareerRunState): Job | null {
  const offered = state.availableJobs.filter(
    (job) => job.applicationStatus === "offered",
  );
  if (offered.length === 0) return null;
  const upgrades = offered.filter((job) =>
    isJobUpgrade(state.currentJob, job),
  );
  if (upgrades.length === 0) return null;
  upgrades.sort((a, b) => b.salary - a.salary);
  return upgrades[0];
}

function shouldSearchJobs(
  state: CareerRunState,
  minimumEveryWeeks: number,
): boolean {
  const { player, currentJob } = state;
  if (state.currentJobSearchTries >= player.maxJobSearchTries) return false;
  if (!currentJob) return true;
  return state.currentWeek % minimumEveryWeeks === 0;
}

function affordableCoursePool(
  state: CareerRunState,
  reserve: number,
): Course[] {
  return ALL_COURSES.filter(
    (course) =>
      isCourseAvailable(
        state.player,
        course,
        getFreeCourseTier(state.backgroundId),
      ) &&
      state.player.money >= course.cost + reserve,
  );
}

function goalPreferredTechs(
  state: CareerRunState,
  goal: CareerGoalId,
): string[] {
  if (goal === "full_stack_polyglot") {
    const frontEnd = state.player.skills.specializations.frontEnd ?? 0;
    const backEnd = state.player.skills.specializations.backEnd ?? 0;
    return frontEnd <= backEnd
      ? ["frontEnd", "backEnd"]
      : ["backEnd", "frontEnd"];
  }
  if (goal === "climb_to_lead") {
    const title = state.currentJob?.title ?? "";
    const primary = title.includes("Front-End") ? "frontEnd" : "backEnd";
    const teamLead = state.player.skills.specializations.teamLead ?? 0;
    const seniorityRank = getSeniorityRank(
      state.currentJob?.seniorityLevel ?? "Unemployed",
    );
    return seniorityRank >= getSeniorityRank("Senior") && teamLead < 60
      ? [primary, "teamLead"]
      : [primary];
  }
  return ["frontEnd", "backEnd"];
}

function pickCourse(
  state: CareerRunState,
  ctx: StrategyContext,
  options: { reserve: number; freeOnly: boolean; preferGoalTrack: boolean },
): Course | null {
  if (state.currentCourse) return null;

  let pool = affordableCoursePool(state, options.reserve);
  if (options.freeOnly) {
    pool = pool.filter((course) => course.cost === 0);
  }
  if (pool.length === 0) return null;

  if (options.preferGoalTrack) {
    const preferred = goalPreferredTechs(state, ctx.goal);
    const track = pool.filter(
      (course) =>
        course.category === "specializations" &&
        preferred.includes(course.tech),
    );
    if (track.length > 0) {
      track.sort((a, b) => {
        const techOrder =
          preferred.indexOf(a.tech) - preferred.indexOf(b.tech);
        if (techOrder !== 0) return techOrder;
        return a.difficulty - b.difficulty;
      });
      return track[0];
    }
  }

  pool.sort((a, b) => a.cost - b.cost || a.difficulty - b.difficulty);
  return pool[0];
}

function pickRandomCourse(state: CareerRunState, rng: Rng): Course | null {
  if (state.currentCourse) return null;
  const pool = affordableCoursePool(state, 0);
  if (pool.length === 0) return null;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

function nextLifestyleUpgrade(state: CareerRunState): PassiveItem | null {
  for (const slot of LIFESTYLE_SLOTS) {
    const active = getActiveLifestyleItem(state.player, slot);
    const currentTier = active?.tier ?? 0;
    const nextItem = ALL_ITEMS.find(
      (item) => item.lifestyleSlot === slot && item.tier === currentTier + 1,
    );
    if (nextItem) return nextItem;
  }
  return null;
}

function canWorkTask(state: CareerRunState): boolean {
  const task = state.currentJobTask;
  if (!state.currentJob || !task) return false;
  if (task.currentProgress >= task.requiredProgress) return false;
  const energyCost = getEffectiveWorkEnergyCost(
    state.player,
    task.costPerProgress,
  );
  return state.player.currentEnergy >= energyCost;
}

function isTaskCompleted(state: CareerRunState): boolean {
  const task = state.currentJobTask;
  return Boolean(task && task.currentProgress >= task.requiredProgress);
}

function isTaskUrgent(state: CareerRunState): boolean {
  const task = state.currentJobTask;
  return Boolean(task && task.duration <= 1);
}

function canWorkProject(state: CareerRunState): boolean {
  if (!state.currentCourse || !state.currentCourseFinalProject) return false;
  const project = state.currentCourseFinalProject;
  if (project.currentProgress >= project.requiredProgress) return false;
  const energyCost = getEffectiveWorkEnergyCost(
    state.player,
    state.currentCourse.statImpact.energy,
  );
  return state.player.currentEnergy >= energyCost;
}

function isProjectCompleted(state: CareerRunState): boolean {
  const project = state.currentCourseFinalProject;
  return Boolean(project && project.currentProgress >= project.requiredProgress);
}

function canDecompress(state: CareerRunState, threshold: number): boolean {
  const { player } = state;
  return (
    player.currentFocus < threshold &&
    player.currentFocus < player.focusMax &&
    player.currentEnergy >= DECOMPRESS_ENERGY_COST
  );
}

function getAffordableLifestyleUpgrade(
  state: CareerRunState,
  reserve: number,
): PassiveItem | null {
  const upgrade = nextLifestyleUpgrade(state);
  if (!upgrade) return null;
  const salary = state.currentJob?.salary ?? 0;
  const upkeep = upgrade.weeklyUpkeep ?? 0;
  if (salary > 0 && salary < upkeep * 5) return null;
  if (state.player.money < upgrade.cost + reserve) return null;
  return upgrade;
}

function canRequestPromotion(state: CareerRunState): boolean {
  return Boolean(evaluatePromotionReadiness(state)?.isEligible);
}

/**
 * Competent play (GDD 07): searches jobs, applies to the best hire chance,
 * works tasks before deadlines, takes courses toward the goal, decompresses at
 * Focus < 35, buys lifestyle when net cash allows, picks perks by weight.
 */
const competentStrategy: SimStrategy = {
  id: "competent",
  pickPerk: (draft, ctx) => pickHighestWeightPerk(draft, ctx.rng),
  pickEventChoice: (event, ctx) => pickEffectChoice(event, ctx, "balanced"),
  nextAction: (state, ctx) => {
    if (state.pendingConversionOffer) return { type: "acceptConversionOffer" };
    if (canRequestPromotion(state)) return { type: "requestPromotion" };

    const offered = getPendingOfferedJob(state);
    if (offered) return { type: "acceptJobOffer", jobId: offered.id };

    if (shouldSearchJobs(state, 4) && state.availableJobs.length < 12) {
      return { type: "searchJobs" };
    }

    const candidate = getBestHireCandidate(state, true, true, ctx.goal);
    if (
      candidate &&
      (state.currentJob === null || state.currentWeek % 3 === 0)
    ) {
      return { type: "applyToJob", jobId: candidate.id };
    }

    if (isTaskCompleted(state)) return { type: "claimJobTask" };

    if (isTaskUrgent(state) && canWorkTask(state)) {
      return { type: "workJobTask" };
    }

    if (canDecompress(state, 60)) return { type: "decompress" };

    if (isProjectCompleted(state)) return { type: "claimCourse" };
    if (canWorkTask(state)) return { type: "workJobTask" };
    if (canWorkProject(state)) return { type: "workFinalProject" };

    const course = pickCourse(state, ctx, {
      reserve: 450,
      freeOnly: false,
      preferGoalTrack: true,
    });
    if (course) return { type: "enrollInCourse", courseId: course.id };

    const lifestyle = getAffordableLifestyleUpgrade(state, 700);
    if (lifestyle) return { type: "buyItem", itemId: lifestyle.id };

    return null;
  },
};

/** Grinder play: all work, no recovery, no lifestyle. Expected to burn out. */
const grinderStrategy: SimStrategy = {
  id: "grinder",
  pickPerk: (draft, ctx) => pickHighestWeightPerk(draft, ctx.rng),
  pickEventChoice: (event, ctx) => pickEffectChoice(event, ctx, "energy"),
  nextAction: (state, ctx) => {
    if (state.pendingConversionOffer) return { type: "acceptConversionOffer" };
    if (canRequestPromotion(state)) return { type: "requestPromotion" };

    const offered = getPendingOfferedJob(state);
    if (offered) return { type: "acceptJobOffer", jobId: offered.id };

    if (!state.currentJob) {
      if (shouldSearchJobs(state, 1)) return { type: "searchJobs" };
      const candidate = getBestHireCandidate(state, false, false);
      if (candidate) return { type: "applyToJob", jobId: candidate.id };
    }

    if (isTaskCompleted(state)) return { type: "claimJobTask" };
    if (canWorkTask(state)) return { type: "workJobTask" };

    if (isProjectCompleted(state)) return { type: "claimCourse" };
    if (canWorkProject(state)) return { type: "workFinalProject" };

    const course = pickCourse(state, ctx, {
      reserve: 200,
      freeOnly: true,
      preferGoalTrack: false,
    });
    if (course) return { type: "enrollInCourse", courseId: course.id };

    return null;
  },
};

/** Scholar play: courses first, minimum work to keep the job. */
const scholarStrategy: SimStrategy = {
  id: "scholar",
  pickPerk: (draft, ctx) => pickHighestWeightPerk(draft, ctx.rng),
  pickEventChoice: (event, ctx) => pickEffectChoice(event, ctx, "learning"),
  nextAction: (state, ctx) => {
    if (state.pendingConversionOffer) return { type: "acceptConversionOffer" };
    if (canRequestPromotion(state)) return { type: "requestPromotion" };

    const offered = getPendingOfferedJob(state);
    if (offered) return { type: "acceptJobOffer", jobId: offered.id };

    if (!state.currentJob && state.currentCourse === null) {
      if (shouldSearchJobs(state, 1)) return { type: "searchJobs" };
      const candidate = getBestHireCandidate(state, false, false);
      if (candidate) return { type: "applyToJob", jobId: candidate.id };
    }

    if (isProjectCompleted(state)) return { type: "claimCourse" };
    if (isTaskCompleted(state)) return { type: "claimJobTask" };

    if (isTaskUrgent(state) && canWorkTask(state)) {
      return { type: "workJobTask" };
    }
    if (canDecompress(state, 25)) return { type: "decompress" };

    if (canWorkProject(state)) return { type: "workFinalProject" };

    const course = pickCourse(state, ctx, {
      reserve: 250,
      freeOnly: false,
      preferGoalTrack: true,
    });
    if (course) return { type: "enrollInCourse", courseId: course.id };

    if (canWorkTask(state)) return { type: "workJobTask" };
    return null;
  },
};

/** Random play: chaotic, mostly unplanned. Expected to fail most runs. */
const randomStrategy: SimStrategy = {
  id: "random",
  pickPerk: (draft, ctx) =>
    draft[Math.min(draft.length - 1, Math.floor(ctx.rng() * draft.length))].id,
  pickEventChoice: (event, ctx) => pickEffectChoice(event, ctx, "random"),
  nextAction: (state, ctx) => {
    if (state.pendingConversionOffer && ctx.rng() < 0.5) {
      return { type: "acceptConversionOffer" };
    }
    if (canRequestPromotion(state) && ctx.rng() < 0.5) {
      return { type: "requestPromotion" };
    }
    if (ctx.actionsThisWeek > 0 && ctx.rng() < 0.4) return null;

    const options: SimAction[] = [];
    if (isTaskCompleted(state)) options.push({ type: "claimJobTask" });
    if (isProjectCompleted(state)) options.push({ type: "claimCourse" });
    if (canWorkTask(state)) options.push({ type: "workJobTask" });
    if (canWorkProject(state)) options.push({ type: "workFinalProject" });
    if (canDecompress(state, 60)) options.push({ type: "decompress" });

    const offered = state.availableJobs.find(
      (job) => job.applicationStatus === "offered",
    );
    if (offered) {
      options.push({ type: "acceptJobOffer", jobId: offered.id });
    }
    if (shouldSearchJobs(state, 2)) options.push({ type: "searchJobs" });
    const candidate = state.availableJobs.find((job) => !job.applicationStatus);
    if (candidate) {
      options.push({ type: "applyToJob", jobId: candidate.id });
    }
    if (!state.currentCourse) {
      const course = pickRandomCourse(state, ctx.rng);
      if (course) {
        options.push({ type: "enrollInCourse", courseId: course.id });
      }
    }
    const lifestyle = nextLifestyleUpgrade(state);
    if (lifestyle && state.player.money > lifestyle.cost + 100) {
      options.push({ type: "buyItem", itemId: lifestyle.id });
    }

    if (options.length === 0) return null;
    const index = Math.min(
      options.length - 1,
      Math.floor(ctx.rng() * options.length),
    );
    return options[index];
  },
};

const STRATEGIES: Readonly<Record<SimStrategyId, SimStrategy>> = {
  random: randomStrategy,
  competent: competentStrategy,
  grinder: grinderStrategy,
  scholar: scholarStrategy,
};

export function getStrategy(id: SimStrategyId): SimStrategy {
  return STRATEGIES[id];
}

export const SIM_ALL_COURSES = ALL_COURSES;
