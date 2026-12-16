import { COMPANIES, type Company } from "../data/companies";
import { JOB_TEMPLATES } from "../data/jobs";
import { roundUpToNearestMultiple } from "../utils/roundAuxFunctions";
import type { WeekRecapAlert } from "./advanceWeek";
import { updateRunPeakMetrics } from "./careerLifecycle";
import {
  appendRunLogEntries,
  appendRunLogEntry,
  createJobEndedLog,
  createPromotionLog,
} from "./runLog";
import { getSortedJobRequirements } from "./getSortedJobRequirements";
import type { CareerRunState } from "./initialRun";
import type { ConversionOffer, Job } from "./interfaces/Job";
import type { RunStats } from "./interfaces/Persistence";
import type { Player } from "./interfaces/Player";
import { bumpRunStat } from "./runStats";
import type { Task } from "./interfaces/Task";
import { calculateJobApplicationOdds } from "./jobApplications";
import { buildJobFromTemplateAndCompany } from "./jobsGeneration";
import {
  applyPerkXpBonus,
  getAggregatedPerkEffects,
  getEffectiveTeamLeadTenureGain,
  getEffectiveWorkEnergyCost,
  rollLuckyBreakCrit,
} from "./perks";
import { addExpToPlayer } from "./playerExpFunctions";
import { clampStatValue } from "./playerStatsFunctions";
import { generateTask } from "./taskGeneration";
import { getJobTaskSessionProgress, getTaskSessionsLeft } from "./workSessions";

export const MAX_MISSED_TASK_STRIKES = 3;
export const MISSED_TASK_FOCUS_PENALTY = 15;
export const WEEKLY_GROWTH_INTERVAL_WEEKS = 4;
export const PROMOTION_COOLDOWN_WEEKS = 4;
export const MIN_CONVERSION_SKILL_MATCH_PERCENT = 60;
export const MAX_CONVERSION_MISSED_TASKS = 1;
export const MIN_PROMOTION_SKILL_MATCH_PERCENT = 80;
export const MIN_PROMOTION_APPROVAL_PERCENT = 15;
export const MAX_PROMOTION_APPROVAL_PERCENT = 95;

const PROMOTION_THRESHOLDS_BY_SENIORITY: Record<
  string,
  { minTenure: number; minCompletedTasks: number }
> = {
  // Keyed by `Job.seniorityLevel` (lowercase level keys from data/jobs.ts).
  // Display-name keys used to sit here and never matched, so every level fell
  // back to 26 Weeks / 4 tasks (C4 fix).
  intern: { minTenure: 8, minCompletedTasks: 2 },
  trainee: { minTenure: 13, minCompletedTasks: 3 },
  jr: { minTenure: 26, minCompletedTasks: 4 },
  mid: { minTenure: 39, minCompletedTasks: 5 },
  senior: { minTenure: 52, minCompletedTasks: 6 },
};

export type JobTaskErrorCode =
  | "noActiveJob"
  | "noActiveTask"
  | "taskAlreadyCompleted"
  | "taskNotCompleted"
  | "notEnoughEnergy";

export type PromotionErrorCode =
  | "noActiveJob"
  | "noPromotionAvailable"
  | "promotionCooldownActive"
  | "promotionRequirementsNotMet";

export type ConversionOfferErrorCode = "noConversionOffer";

export interface TaskRewardBreakdown {
  baseXp: number;
  bonusXp: number;
  totalXp: number;
  learningBonusPercent: number;
  softSkillsGained: number;
  learningSkillsGained: number;
  programmingSkillsGained: number;
  skillsGained: Record<string, number>;
}

export type WorkOnJobTaskResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      progressAdded: number;
      bonusProgress: number;
      wasCritical: boolean;
      critBonus: number;
      energySpent: number;
      isCompleted: boolean;
      sessionsCompleted: number;
      critSessions: number;
    }
  | {
      ok: false;
      error: JobTaskErrorCode;
    };

export type ClaimJobTaskRewardResult<
  T extends CareerRunState = CareerRunState,
> =
  | ({
      ok: true;
      state: T;
      leveledUp: boolean;
      newTask: Task;
    } & TaskRewardBreakdown)
  | {
      ok: false;
      error: JobTaskErrorCode;
    };

export interface PromotionRequirementCheck {
  name: string;
  level: number;
  isMet: boolean;
}

export interface PromotionReadiness {
  nextJob: Job;
  salaryRaise: number;
  currentTenure: number;
  requiredTenure: number;
  tenureMet: boolean;
  completedTasks: number;
  requiredCompletedTasks: number;
  tasksMet: boolean;
  skillMatchPercent: number;
  requiredSkillMatchPercent: number;
  programmingSkillsMet: boolean;
  requiredProgrammingSkills: number;
  skillsMet: boolean;
  nextTierRequirements: PromotionRequirementCheck[];
  cooldownWeeks: number;
  isEligible: boolean;
  approvalChancePercent: number;
}

export type RequestPromotionResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      approved: true;
      state: T;
      promotedJob: Job;
      salaryRaise: number;
      approvalChancePercent: number;
    }
  | {
      ok: true;
      approved: false;
      state: T;
      cooldownWeeks: number;
      approvalChancePercent: number;
    }
  | {
      ok: false;
      error: PromotionErrorCode;
    };

export type ConversionOfferDecisionResult<
  T extends CareerRunState = CareerRunState,
> =
  | {
      ok: true;
      state: T;
      offer: ConversionOffer;
    }
  | {
      ok: false;
      error: ConversionOfferErrorCode;
    };

export interface WeeklyJobTickResult<
  T extends CareerRunState = CareerRunState,
> {
  state: T;
  alerts: WeekRecapAlert[];
  requiresModal: boolean;
  skillsGained: Record<string, number>;
}

function resolveCompanyForJob(job: Job): Company {
  const dashIndex = job.id.lastIndexOf("-");
  if (dashIndex > 0) {
    const companyId = job.id.slice(dashIndex + 1);
    const byId = COMPANIES.find((c) => c.id === companyId);
    if (byId) return byId;
  }

  const byName = COMPANIES.find((c) => c.name === job.company);
  if (byName) return byName;

  return {
    id: "custom_company",
    name: job.company,
    salaryModifier: job.salaryModifier,
    statImpactModifier: 1,
    learningSkillsBonus: 1,
    promotionBonusByExperience: 40,
    prestige: 1,
  };
}

export function buildPromotedJob(
  currentJob: Job,
  player: Player,
): { job: Job; salaryRaise: number } | null {
  const nextTemplateId = currentJob.promotions?.[0];
  if (!nextTemplateId) return null;

  const nextTemplate = JOB_TEMPLATES.find((t) => t.id === nextTemplateId);
  if (!nextTemplate) return null;

  const company = resolveCompanyForJob(currentJob);
  const basePromotedJob = buildJobFromTemplateAndCompany(
    nextTemplate,
    company,
    currentJob.isRemote,
  );

  const experienceBonusRaw =
    player.experience > 0
      ? Math.floor(
          (player.experience / 26) * company.promotionBonusByExperience * 0.5,
        )
      : 0;
  const cappedExperienceBonus =
    experienceBonusRaw > 0
      ? roundUpToNearestMultiple(
          Math.min(basePromotedJob.salary * 0.5, experienceBonusRaw),
          10,
        )
      : 0;

  const promotedSalary =
    nextTemplate.baseSalary > 0
      ? Math.max(
          basePromotedJob.salary + cappedExperienceBonus,
          currentJob.salary + 10,
        )
      : 0;

  const promotedJob: Job = {
    ...basePromotedJob,
    salary: promotedSalary,
  };

  return {
    job: promotedJob,
    salaryRaise: Math.max(0, promotedSalary - currentJob.salary),
  };
}

export function evaluatePromotionReadiness(
  state: CareerRunState,
): PromotionReadiness | null {
  const { currentJob, player } = state;
  if (!currentJob) return null;

  const promoted = buildPromotedJob(currentJob, player);
  if (!promoted) return null;

  const { job: nextJob, salaryRaise } = promoted;
  const thresholds = PROMOTION_THRESHOLDS_BY_SENIORITY[
    currentJob.seniorityLevel
  ] ?? { minTenure: 26, minCompletedTasks: 4 };

  const currentTenure = player.currentJobTenure ?? 0;
  const tenureMet = currentTenure >= thresholds.minTenure;

  const completedTasks = state.currentJobCompletedTasks;
  const tasksMet = completedTasks >= thresholds.minCompletedTasks;

  const nextOdds = calculateJobApplicationOdds(player, nextJob);
  const requiredProgrammingSkills =
    nextJob.requirements.minProgrammingSkills ?? 0;
  const programmingSkillsMet =
    player.programmingSkills >= requiredProgrammingSkills;
  const skillsMet =
    nextOdds.skillMatchPercent >= MIN_PROMOTION_SKILL_MATCH_PERCENT &&
    programmingSkillsMet;

  const nextTierRequirements = getSortedJobRequirements(
    player,
    nextJob.requirements,
  );

  const extraTenureWeeks = Math.max(0, currentTenure - thresholds.minTenure);
  const softSkillsBonus = Math.min(35, Math.round(player.softSkills * 0.45));
  const tenureBonus = Math.min(20, Math.floor(extraTenureWeeks * 1.5));
  const skillExcessBonus = Math.max(
    0,
    Math.round((nextOdds.skillMatchPercent - MIN_PROMOTION_SKILL_MATCH_PERCENT) * 0.5),
  );
  const missedTasksPenalty = state.currentJobMissedTasks * 15;
  const perkPromotionBonus =
    getAggregatedPerkEffects(player).promotionOddsBonusPercent;

  const rawApproval =
    45 +
    softSkillsBonus +
    tenureBonus +
    skillExcessBonus +
    perkPromotionBonus -
    missedTasksPenalty;
  const approvalChancePercent = Math.max(
    MIN_PROMOTION_APPROVAL_PERCENT,
    Math.min(MAX_PROMOTION_APPROVAL_PERCENT, rawApproval),
  );

  const cooldownWeeks = state.promotionCooldownWeeks;
  const isEligible =
    tenureMet && tasksMet && skillsMet && cooldownWeeks === 0;

  return {
    nextJob,
    salaryRaise,
    currentTenure,
    requiredTenure: thresholds.minTenure,
    tenureMet,
    completedTasks,
    requiredCompletedTasks: thresholds.minCompletedTasks,
    tasksMet,
    skillMatchPercent: nextOdds.skillMatchPercent,
    requiredSkillMatchPercent: MIN_PROMOTION_SKILL_MATCH_PERCENT,
    programmingSkillsMet,
    requiredProgrammingSkills,
    skillsMet,
    nextTierRequirements,
    cooldownWeeks,
    isEligible,
    approvalChancePercent,
  };
}

export function requestPromotion<T extends CareerRunState>(
  state: T,
  rng: () => number = Math.random,
): RequestPromotionResult<T> {
  if (!state.currentJob) {
    return { ok: false, error: "noActiveJob" };
  }

  const readiness = evaluatePromotionReadiness(state);
  if (!readiness) {
    return { ok: false, error: "noPromotionAvailable" };
  }

  if (readiness.cooldownWeeks > 0) {
    return { ok: false, error: "promotionCooldownActive" };
  }

  if (!readiness.tenureMet || !readiness.tasksMet || !readiness.skillsMet) {
    return { ok: false, error: "promotionRequirementsNotMet" };
  }

  const roll = rng() * 100;
  if (roll < readiness.approvalChancePercent) {
    const nextPlayer: Player = {
      ...state.player,
      currentJobTenure: 0,
    };
    const nextTask = generateTask(nextPlayer, readiness.nextJob, rng);

    const promotedState = updateRunPeakMetrics(
      {
        ...state,
        player: nextPlayer,
        currentJob: readiness.nextJob,
        currentJobTask: nextTask,
        currentJobMissedTasks: 0,
        currentJobCompletedTasks: 0,
        promotionsEarned: state.promotionsEarned + 1,
        promotionCooldownWeeks: 0,
        pendingConversionOffer: null,
        availableJobs: state.availableJobs.filter(
          (offer) => offer.id !== readiness.nextJob.id,
        ),
        runLog: appendRunLogEntry(
          state.runLog,
          createPromotionLog(state.currentWeek, {
            company: readiness.nextJob.company,
            seniority: readiness.nextJob.seniorityLevel,
            salaryRaise: readiness.salaryRaise,
          }),
        ),
      },
      readiness.nextJob,
    );

    return {
      ok: true,
      approved: true,
      promotedJob: readiness.nextJob,
      salaryRaise: readiness.salaryRaise,
      approvalChancePercent: readiness.approvalChancePercent,
      state: promotedState,
    };
  }

  return {
    ok: true,
    approved: false,
    cooldownWeeks: PROMOTION_COOLDOWN_WEEKS,
    approvalChancePercent: readiness.approvalChancePercent,
    state: {
      ...state,
      promotionCooldownWeeks: PROMOTION_COOLDOWN_WEEKS,
    },
  };
}

export function acceptConversionOffer<T extends CareerRunState>(
  state: T,
  rng: () => number = Math.random,
): ConversionOfferDecisionResult<T> {
  const offer = state.pendingConversionOffer;
  if (!offer) {
    return { ok: false, error: "noConversionOffer" };
  }

  const nextPlayer: Player = {
    ...state.player,
    currentJobTenure: 0,
  };
  const nextTask = generateTask(nextPlayer, offer.offeredJob, rng);

  const convertedState = updateRunPeakMetrics(
    {
      ...state,
      player: nextPlayer,
      currentJob: offer.offeredJob,
      currentJobTask: nextTask,
      currentJobMissedTasks: 0,
      currentJobCompletedTasks: 0,
      promotionsEarned: state.promotionsEarned + 1,
      promotionCooldownWeeks: 0,
      pendingConversionOffer: null,
      stats: bumpRunStat(state.stats, "conversions"),
      availableJobs: state.availableJobs.filter(
        (job) => job.id !== offer.offeredJob.id,
      ),
    },
    offer.offeredJob,
  );

  return {
    ok: true,
    offer,
    state: convertedState,
  };
}

export function declineConversionOffer<T extends CareerRunState>(
  state: T,
): ConversionOfferDecisionResult<T> {
  const offer = state.pendingConversionOffer;
  if (!offer) {
    return { ok: false, error: "noConversionOffer" };
  }

  return {
    ok: true,
    offer,
    state: {
      ...state,
      pendingConversionOffer: null,
      runLog: appendRunLogEntry(
        state.runLog,
        createPromotionLog(state.currentWeek, {
          company: offer.offeredJob.company,
          seniority: offer.offeredJob.seniorityLevel,
          salaryRaise: offer.salaryRaise,
          viaConversion: true,
        }),
      ),
    },
  };
}

export function calculateTaskRewardBreakdown(
  job: Job,
  task: Task,
  player?: Pick<Player, "acquiredPerks">,
): TaskRewardBreakdown {
  const baseXp = task.rewardExp;
  const learningBonusPercent = Math.max(0, job.statImpact.learningSkills ?? 0);
  const rawJobBonusXp = Math.round((baseXp * learningBonusPercent) / 100);
  const jobBonusXp =
    learningBonusPercent > 0 && baseXp > 0 ? Math.max(1, rawJobBonusXp) : 0;
  const prePerkTotalXp = baseXp + jobBonusXp;
  const totalXp = player
    ? applyPerkXpBonus(player, prePerkTotalXp)
    : prePerkTotalXp;
  const bonusXp = totalXp - baseXp;

  const jobSoftSkills = Math.max(0, job.statImpact.softSkills ?? 0);
  const softSkillsGained =
    jobSoftSkills > 0 ? Math.max(1, Math.round(jobSoftSkills / 2)) : 0;

  const learningSkillsGained = learningBonusPercent >= 3 ? 1 : 0;
  const programmingSkillsGained = task.difficulty > 0 ? 1 : 0;

  return {
    baseXp,
    bonusXp,
    totalXp,
    learningBonusPercent,
    softSkillsGained,
    learningSkillsGained,
    programmingSkillsGained,
    skillsGained: {
      ...(programmingSkillsGained > 0
        ? { programmingSkills: programmingSkillsGained }
        : {}),
      ...(softSkillsGained > 0 ? { softSkills: softSkillsGained } : {}),
      ...(learningSkillsGained > 0
        ? { learningSkills: learningSkillsGained }
        : {}),
    },
  };
}

export function workOnJobTask<T extends CareerRunState>(
  state: T,
  bonusProgress = 0,
  rng: () => number = Math.random,
  sessionCount = 1,
): WorkOnJobTaskResult<T> {
  if (!state.currentJob) {
    return { ok: false, error: "noActiveJob" };
  }

  const task = state.currentJobTask;
  if (!task) {
    return { ok: false, error: "noActiveTask" };
  }

  if (task.currentProgress >= task.requiredProgress) {
    return { ok: false, error: "taskAlreadyCompleted" };
  }

  const effectiveEnergyCost = getEffectiveWorkEnergyCost(
    state.player,
    task.costPerProgress,
  );
  if (state.player.currentEnergy < effectiveEnergyCost) {
    return { ok: false, error: "notEnoughEnergy" };
  }

  const requestedSessions = Math.max(0, Math.floor(sessionCount));
  const affordableSessions =
    effectiveEnergyCost > 0
      ? Math.floor(state.player.currentEnergy / effectiveEnergyCost)
      : requestedSessions;
  const sessionsToRun = Math.min(requestedSessions, affordableSessions);

  let nextState = state;
  let totalProgressAdded = 0;
  let totalBonusProgress = 0;
  let totalCritBonus = 0;
  let sessionsCompleted = 0;
  let critSessions = 0;
  let isCompleted = false;

  for (let session = 0; session < sessionsToRun; session += 1) {
    const currentTask = nextState.currentJobTask;
    if (!currentTask || currentTask.currentProgress >= currentTask.requiredProgress) {
      break;
    }
    if (
      nextState.player.currentEnergy <
      effectiveEnergyCost
    ) {
      break;
    }

    const baseProgress = getJobTaskSessionProgress(
      nextState.player,
      nextState.currentJob!,
    );
    const { wasCritical, critBonus } = rollLuckyBreakCrit(
      nextState.player,
      baseProgress,
      rng,
    );
    const safeBonus = Math.max(0, bonusProgress) + critBonus;
    const rawNextProgress = currentTask.currentProgress + baseProgress + safeBonus;
    const nextProgress = Math.min(
      currentTask.requiredProgress,
      rawNextProgress,
    );
    const nextEnergy = clampStatValue(
      nextState.player.currentEnergy - effectiveEnergyCost,
      nextState.player.energyMax,
    );

    totalProgressAdded += nextProgress - currentTask.currentProgress;
    totalBonusProgress += safeBonus;
    totalCritBonus += critBonus;
    sessionsCompleted += 1;
    if (wasCritical) critSessions += 1;
    isCompleted = nextProgress >= currentTask.requiredProgress;

    nextState = {
      ...nextState,
      player: {
        ...nextState.player,
        currentEnergy: nextEnergy,
      },
      currentJobTask: {
        ...currentTask,
        currentProgress: nextProgress,
      },
    };
    if (isCompleted) break;
  }

  return {
    ok: true,
    progressAdded: totalProgressAdded,
    bonusProgress: totalBonusProgress,
    wasCritical: critSessions > 0,
    critBonus: totalCritBonus,
    energySpent: state.player.currentEnergy - nextState.player.currentEnergy,
    isCompleted,
    sessionsCompleted,
    critSessions,
    state: nextState,
  };
}

export function crunchJobTask<T extends CareerRunState>(
  state: T,
  bonusProgress = 0,
  rng: () => number = Math.random,
): WorkOnJobTaskResult<T> {
  if (!state.currentJob || !state.currentJobTask) {
    return workOnJobTask(state, bonusProgress, rng, 1);
  }
  const cost = getEffectiveWorkEnergyCost(
    state.player,
    state.currentJobTask.costPerProgress,
  );
  const affordableSessions =
    cost > 0 ? Math.floor(state.player.currentEnergy / cost) : 0;
  const sessionsLeft = getTaskSessionsLeft(
    state.player,
    state.currentJob,
    state.currentJobTask,
  );
  return workOnJobTask(
    state,
    bonusProgress,
    rng,
    Math.max(1, Math.min(affordableSessions, sessionsLeft)),
  );
}

/** Run stats after a claimed task: final-Week finishes and Rubber Duck tasks. */
function trackClaimedTask(state: CareerRunState, task: Task): RunStats {
  let stats = state.stats;
  if (task.duration <= 1) stats = bumpRunStat(stats, "finalWeekTasks");
  if (state.player.ownedPassiveItemsIds.some((id) => id.includes("Rubber Duck"))) {
    stats = bumpRunStat(stats, "duckTasks");
  }
  return stats;
}

export function claimJobTaskReward<T extends CareerRunState>(
  state: T,
  rng: () => number = Math.random,
): ClaimJobTaskRewardResult<T> {
  if (!state.currentJob) {
    return { ok: false, error: "noActiveJob" };
  }

  const task = state.currentJobTask;
  if (!task) {
    return { ok: false, error: "noActiveTask" };
  }

  if (task.currentProgress < task.requiredProgress) {
    return { ok: false, error: "taskNotCompleted" };
  }

  const breakdown = calculateTaskRewardBreakdown(
    state.currentJob,
    task,
    state.player,
  );
  const xpUpdate = addExpToPlayer(state.player, breakdown.totalXp);
  const leveledUp = (xpUpdate.level ?? state.player.level) > state.player.level;
  const requiredStack: Array<{ category: "languages" | "frameworks"; skill: string }> = [
    ...Object.entries(state.currentJob.requirements.languages ?? {})
      .filter(([, level]) => level > 0)
      .map(([skill]) => ({ category: "languages" as const, skill })),
    ...Object.entries(state.currentJob.requirements.frameworks ?? {})
      .filter(([, level]) => level > 0)
      .map(([skill]) => ({ category: "frameworks" as const, skill })),
  ];
  const selectedStack =
    requiredStack.length > 0
      ? requiredStack[
          Math.min(
            requiredStack.length - 1,
            Math.max(0, Math.floor(rng() * requiredStack.length)),
          )
        ]
      : null;

  const skillsGained: Record<string, number> = {
    ...breakdown.skillsGained,
  };
  if (selectedStack) {
    skillsGained[selectedStack.skill] = 1;
  }

  const nextPlayer: Player = {
    ...state.player,
    ...xpUpdate,
    softSkills: state.player.softSkills + breakdown.softSkillsGained,
    learningSkills: state.player.learningSkills + breakdown.learningSkillsGained,
    programmingSkills:
      state.player.programmingSkills + breakdown.programmingSkillsGained,
    skills: selectedStack
      ? {
          ...state.player.skills,
          [selectedStack.category]: {
            ...state.player.skills[selectedStack.category],
            [selectedStack.skill]:
              (state.player.skills[selectedStack.category][selectedStack.skill] ??
                10) + 1,
          },
        }
      : state.player.skills,
  };

  const newTask = generateTask(nextPlayer, state.currentJob, rng);

  return {
    ok: true,
    ...breakdown,
    skillsGained,
    leveledUp,
    newTask,
    state: {
      ...state,
      player: nextPlayer,
      currentJobTask: newTask,
      currentJobCompletedTasks: state.currentJobCompletedTasks + 1,
      totalTasksCompleted: state.totalTasksCompleted + 1,
      stats: trackClaimedTask(state, task),
    },
  };
}

export function processWeeklyJobTick<T extends CareerRunState>(
  state: T,
  rng: () => number = Math.random,
): WeeklyJobTickResult<T> {
  const { currentJob } = state;
  if (!currentJob) {
    return { state, alerts: [], requiresModal: false, skillsGained: {} };
  }

  const alerts: WeekRecapAlert[] = [];
  const skillsGained: Record<string, number> = {};
  let requiresModal = false;
  let nextPlayer: Player = { ...state.player };
  let nextJob: Job | null = currentJob;
  let nextTask: Task | null = state.currentJobTask;
  let nextMissedTasks = state.currentJobMissedTasks;
  let nextCompletedTasks = state.currentJobCompletedTasks;
  let nextCooldown = Math.max(0, state.promotionCooldownWeeks - 1);
  let nextPendingConversion = state.pendingConversionOffer;
  const newLogEntries = [];

  // 1. Tick active Job Task deadline (if incomplete)
  if (nextTask && nextTask.currentProgress < nextTask.requiredProgress) {
    const remainingDuration = nextTask.duration - 1;
    if (remainingDuration <= 0) {
      nextMissedTasks += 1;
      nextPlayer = {
        ...nextPlayer,
        currentFocus: clampStatValue(
          nextPlayer.currentFocus - MISSED_TASK_FOCUS_PENALTY,
          nextPlayer.focusMax,
        ),
      };

      if (nextMissedTasks >= MAX_MISSED_TASK_STRIKES) {
        // Fired at 3 strikes — clear current job while preserving experience
        newLogEntries.push(
          createJobEndedLog(state.currentWeek, {
            company: currentJob.company,
            seniority: currentJob.seniorityLevel,
            reason: "fired",
          }),
        );
        alerts.push({
          id: "job_fired",
          severity: "danger",
          titleKey: "jobs:recap.firedTitle",
          messageKey: "jobs:recap.firedMessage",
          params: {
            jobTitle: currentJob.title,
            company: currentJob.company,
          },
        });
        requiresModal = true;
        nextJob = null;
        nextTask = null;
        nextMissedTasks = 0;
        nextCompletedTasks = 0;
        nextCooldown = 0;
        nextPendingConversion = null;
        nextPlayer = {
          ...nextPlayer,
          currentJobTenure: undefined,
        };
      } else {
        alerts.push({
          id: "task_missed",
          severity: "warning",
          titleKey: "jobs:recap.taskMissedTitle",
          messageKey: "jobs:recap.taskMissedMessage",
          params: {
            taskName: nextTask.name,
            focusPenalty: MISSED_TASK_FOCUS_PENALTY,
            strikes: nextMissedTasks,
            maxStrikes: MAX_MISSED_TASK_STRIKES,
          },
        });
        requiresModal = true;
        nextTask = generateTask(nextPlayer, currentJob, rng);
      }
    } else {
      nextTask = {
        ...nextTask,
        duration: remainingDuration,
      };
    }
  }

  // 2. Active job weekly learningSkills & softSkills modifiers (while still employed)
  if (nextJob) {
    const learningBonus = Math.max(0, nextJob.statImpact.learningSkills ?? 0);
    const softBonus = Math.max(0, nextJob.statImpact.softSkills ?? 0);
    const tenure = nextPlayer.currentJobTenure ?? 0;

    if (learningBonus > 0) {
      const baseWeeklyXp = Math.max(1, Math.round(learningBonus * 5));
      const weeklyXp = applyPerkXpBonus(nextPlayer, baseWeeklyXp);
      const xpUpdate = addExpToPlayer(nextPlayer, weeklyXp);
      nextPlayer = {
        ...nextPlayer,
        ...xpUpdate,
        learningSkills:
          nextPlayer.learningSkills +
          (tenure > 0 && tenure % WEEKLY_GROWTH_INTERVAL_WEEKS === 0 ? 1 : 0),
      };
    }

    if (
      softBonus > 0 &&
      tenure > 0 &&
      tenure % WEEKLY_GROWTH_INTERVAL_WEEKS === 0
    ) {
      nextPlayer = {
        ...nextPlayer,
        softSkills:
          nextPlayer.softSkills + Math.max(1, Math.round(softBonus / 2)),
      };
    }

    if (tenure > 0 && tenure % WEEKLY_GROWTH_INTERVAL_WEEKS === 0) {
      const nextSpecializations = { ...nextPlayer.skills.specializations };
      const frontEndRequirement =
        nextJob.requirements.specializations?.frontEnd ?? 0;
      const backEndRequirement =
        nextJob.requirements.specializations?.backEnd ?? 0;
      const trackSpecialization =
        frontEndRequirement > 0 || backEndRequirement > 0
          ? backEndRequirement > frontEndRequirement
            ? "backEnd"
            : "frontEnd"
          : null;

      if (trackSpecialization) {
        nextSpecializations[trackSpecialization] =
          (nextSpecializations[trackSpecialization] ?? 10) + 1;
        skillsGained[trackSpecialization] = 1;
      }

      const seniority = nextJob.seniorityLevel.toLowerCase();
      if (seniority === "senior" || seniority === "lead") {
        const teamLeadGain = getEffectiveTeamLeadTenureGain(nextPlayer, 1);
        nextSpecializations.teamLead =
          (nextSpecializations.teamLead ?? 10) + teamLeadGain;
        skillsGained.teamLead = teamLeadGain;
      }

      nextPlayer = {
        ...nextPlayer,
        skills: {
          ...nextPlayer.skills,
          specializations: nextSpecializations,
        },
      };
    }

    // 3. Fixed-term contract countdown & Conversion Offer evaluation
    if (nextJob.duration !== undefined && tenure >= nextJob.duration) {
      const minTasksForConversion = nextJob.duration <= 13 ? 2 : 3;
      const promoted = buildPromotedJob(nextJob, nextPlayer);
      const nextSkillMatch = promoted
        ? calculateJobApplicationOdds(nextPlayer, promoted.job)
            .skillMatchPercent
        : 0;

      const qualifiesForConversion =
        promoted !== null &&
        nextMissedTasks <= MAX_CONVERSION_MISSED_TASKS &&
        nextCompletedTasks >= minTasksForConversion &&
        nextSkillMatch >= MIN_CONVERSION_SKILL_MATCH_PERCENT;

      if (qualifiesForConversion && promoted) {
        nextPendingConversion = {
          fromJobTitle: nextJob.title,
          fromSeniorityLevel: nextJob.seniorityLevel,
          company: nextJob.company,
          offeredJob: promoted.job,
          salaryRaise: promoted.salaryRaise,
        };
        alerts.push({
          id: "contract_conversion_offer",
          severity: "info",
          titleKey: "jobs:recap.conversionOfferTitle",
          messageKey: "jobs:recap.conversionOfferMessage",
          params: {
            company: nextJob.company,
            nextSeniority: promoted.job.seniorityLevel,
            nextTitle: promoted.job.title,
          },
        });
      } else {
        alerts.push({
          id: "contract_ended",
          severity: "warning",
          titleKey: "jobs:recap.contractEndedTitle",
          messageKey: "jobs:recap.contractEndedMessage",
          params: {
            jobTitle: nextJob.title,
            seniority: nextJob.seniorityLevel,
            company: nextJob.company,
          },
        });
        requiresModal = true;
      }

      // Fixed-term contract concludes cleanly (experience preserved!)
      newLogEntries.push(
        createJobEndedLog(state.currentWeek, {
          company: nextJob.company,
          seniority: nextJob.seniorityLevel,
          reason: "contract_ended",
        }),
      );
      nextJob = null;
      nextTask = null;
      nextMissedTasks = 0;
      nextCompletedTasks = 0;
      nextCooldown = 0;
      nextPlayer = {
        ...nextPlayer,
        currentJobTenure: undefined,
      };
    }
  }

  return {
    state: {
      ...state,
      player: nextPlayer,
      currentJob: nextJob,
      currentJobTask: nextTask,
      currentJobMissedTasks: nextMissedTasks,
      currentJobCompletedTasks: nextCompletedTasks,
      promotionCooldownWeeks: nextCooldown,
      pendingConversionOffer: nextPendingConversion,
      ...(newLogEntries.length > 0
        ? { runLog: appendRunLogEntries(state.runLog, newLogEntries) }
        : {}),
    },
    alerts,
    requiresModal,
    skillsGained,
  };
}
