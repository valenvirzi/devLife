import { updateRunPeakMetrics } from "./careerLifecycle";
import { appendRunLogEntry, createJobStartedLog } from "./runLog";
import type { CareerRunState } from "./initialRun";
import { runModifiers } from "./runSetup";
import type { Job } from "./interfaces/Job";
import type { RunStats } from "./interfaces/Persistence";
import type { Player } from "./interfaces/Player";
import { bumpRunStat, getRunStat, recordCompanyWorked } from "./runStats";
import { getAggregatedPerkEffects } from "./perks";
import { clampStatValue } from "./playerStatsFunctions";
import { generateTask } from "./taskGeneration";

export const JOB_REJECTION_FOCUS_PENALTY = 5;
export const MIN_HIRE_CHANCE_PERCENT = 5;
export const MAX_HIRE_CHANCE_PERCENT = 95;

export type ApplicationGapKind =
  | "experience"
  | "programmingSkills"
  | "skill"
  | "competition"
  | "softSkills";

export interface ApplicationGap {
  kind: ApplicationGapKind;
  skillKey?: string;
  current: number;
  required: number;
}

export interface JobApplicationOdds {
  skillMatchPercent: number;
  experienceMatchPercent: number;
  hireChancePercent: number;
  softSkillsBonusPercent: number;
  competitionPenaltyPercent: number;
  biggestGap: ApplicationGap;
}

export type JobApplicationErrorCode =
  | "jobNotFound"
  | "alreadyApplied"
  | "offerNotPending";

export type ApplyToJobOfferResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      accepted: true;
      state: T;
      job: Job;
      odds: JobApplicationOdds;
    }
  | {
      ok: true;
      accepted: false;
      state: T;
      job: Job;
      odds: JobApplicationOdds;
      focusPenalty: number;
      biggestGap: ApplicationGap;
    }
  | {
      ok: false;
      error: JobApplicationErrorCode;
    };

export type AcceptJobOfferResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      job: Job;
    }
  | {
      ok: false;
      error: JobApplicationErrorCode;
    };

export type DeclineJobOfferResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      job: Job;
    }
  | {
      ok: false;
      error: JobApplicationErrorCode;
    };

interface GapCandidate extends ApplicationGap {
  deficitRatio: number;
  absoluteDeficit: number;
}

/** Share of the skill score kept with zero experience: experience gates the market (B7). */
export const EXPERIENCE_GATE_FLOOR = 0.05;
export const EXPERIENCE_GATE_EXPONENT = 2;
/** Below this share of the required experience an application cannot succeed. */
export const EXPERIENCE_HARD_GATE_RATIO = 0.95;

export function calculateJobApplicationOdds(
  player: Player,
  job: Job,
  activeModifiers: readonly string[] = [],
): JobApplicationOdds {
  const { requirements } = job;
  const skillRatios: number[] = [];
  const gaps: GapCandidate[] = [];

  const registerGap = (
    kind: ApplicationGapKind,
    current: number,
    required: number,
    skillKey?: string,
  ) => {
    if (required > 0 && current < required) {
      gaps.push({
        kind,
        skillKey,
        current,
        required,
        deficitRatio: (required - current) / required,
        absoluteDeficit: required - current,
      });
    }
  };

  const evaluateSkillMap = (
    requiredMap: Record<string, number> | undefined,
    playerMap: Record<string, number>,
  ) => {
    if (!requiredMap) return;
    for (const [skillKey, requiredLevel] of Object.entries(requiredMap)) {
      if (requiredLevel <= 0) continue;
      const currentLevel = playerMap[skillKey] ?? 0;
      skillRatios.push(Math.min(1, currentLevel / requiredLevel));
      registerGap("skill", currentLevel, requiredLevel, skillKey);
    }
  };

  evaluateSkillMap(requirements.specializations, player.skills.specializations);
  evaluateSkillMap(requirements.languages, player.skills.languages);
  evaluateSkillMap(requirements.frameworks, player.skills.frameworks);

  if (requirements.minProgrammingSkills && requirements.minProgrammingSkills > 0) {
    skillRatios.push(
      Math.min(1, player.programmingSkills / requirements.minProgrammingSkills),
    );
    registerGap(
      "programmingSkills",
      player.programmingSkills,
      requirements.minProgrammingSkills,
    );
  }

  const skillMatchRatio =
    skillRatios.length > 0
      ? skillRatios.reduce((sum, ratio) => sum + ratio, 0) / skillRatios.length
      : 1;
  const skillMatchPercent = Math.round(skillMatchRatio * 100);

  const minExperience = requirements.minExperience ?? 0;
  const experienceRatio =
    minExperience <= 0 ? 1 : Math.min(1, player.experience / minExperience);
  const experienceMatchPercent = Math.round(experienceRatio * 100);
  registerGap("experience", player.experience, minExperience);

  const requirementsScore =
    minExperience > 0
      ? skillMatchRatio * (EXPERIENCE_GATE_FLOOR + (1 - EXPERIENCE_GATE_FLOOR) * experienceRatio)
      : skillMatchRatio;

  const baseChance = 0.05 + requirementsScore * 0.75;
  const softSkillsBonus = Math.min(0.25, (Math.max(0, player.softSkills) / 100) * 0.25);
  const excessExperience = Math.max(0, player.experience - minExperience);
  const excessExperienceBonus = Math.min(0.08, (excessExperience / 104) * 0.08);
  const competitionPenalty = Math.min(
    0.32,
    Math.max(0, (Math.log10(Math.max(1, job.otherApplicants)) - 1) * 0.08),
  );

  const perkInterviewBonus =
    getAggregatedPerkEffects(player).interviewOddsBonusPercent;
  const unscaledChance =
    baseChance + softSkillsBonus + excessExperienceBonus - competitionPenalty;
  const experienceGateFactor =
    minExperience > 0
      ? EXPERIENCE_GATE_FLOOR +
        (1 - EXPERIENCE_GATE_FLOOR) * experienceRatio ** EXPERIENCE_GATE_EXPONENT
      : 1;
  const rawHireChancePercent =
    Math.round(unscaledChance * experienceGateFactor * 100) +
    perkInterviewBonus -
    runModifiers(activeModifiers).hireChancePenaltyPoints;
  const hireChancePercent =
    minExperience > 0 && experienceRatio < EXPERIENCE_HARD_GATE_RATIO
      ? 0
      : Math.max(
          MIN_HIRE_CHANCE_PERCENT,
          Math.min(MAX_HIRE_CHANCE_PERCENT, rawHireChancePercent),
        );

  let biggestGap: ApplicationGap;
  if (gaps.length > 0) {
    gaps.sort((a, b) => {
      if (b.deficitRatio !== a.deficitRatio) {
        return b.deficitRatio - a.deficitRatio;
      }
      return b.absoluteDeficit - a.absoluteDeficit;
    });
    const top = gaps[0];
    biggestGap = {
      kind: top.kind,
      skillKey: top.skillKey,
      current: top.current,
      required: top.required,
    };
  } else if (job.otherApplicants >= 500) {
    biggestGap = {
      kind: "competition",
      current: job.otherApplicants,
      required: 0,
    };
  } else {
    biggestGap = {
      kind: "softSkills",
      current: player.softSkills,
      required: Math.max(player.softSkills + 10, 50),
    };
  }

  return {
    skillMatchPercent,
    experienceMatchPercent,
    hireChancePercent,
    softSkillsBonusPercent: Math.round(softSkillsBonus * 100),
    competitionPenaltyPercent: Math.round(competitionPenalty * 100),
    biggestGap,
  };
}

export function applyToJobOffer<T extends CareerRunState>(
  state: T,
  jobId: string,
  rng: () => number = Math.random,
): ApplyToJobOfferResult<T> {
  const job = state.availableJobs.find((offer) => offer.id === jobId);
  if (!job) {
    return { ok: false, error: "jobNotFound" };
  }

  if (job.applicationStatus) {
    return { ok: false, error: "alreadyApplied" };
  }

  const odds = calculateJobApplicationOdds(
    state.player,
    job,
    state.activeModifiers,
  );
  const roll = rng() * 100;
  const accepted = roll < odds.hireChancePercent;

  if (accepted) {
    const updatedJob: Job = { ...job, applicationStatus: "offered" };
    return {
      ok: true,
      accepted: true,
      job: updatedJob,
      odds,
      state: {
        ...state,
        availableJobs: state.availableJobs.map((offer) =>
          offer.id === jobId ? updatedJob : offer,
        ),
      },
    };
  }

  const nextFocus = clampStatValue(
    state.player.currentFocus - JOB_REJECTION_FOCUS_PENALTY,
    state.player.focusMax,
  );
  const focusPenalty = state.player.currentFocus - nextFocus;
  const rejectedJob: Job = { ...job, applicationStatus: "rejected" };

  return {
    ok: true,
    accepted: false,
    job: rejectedJob,
    odds,
    focusPenalty,
    biggestGap: odds.biggestGap,
    state: {
      ...state,
      player: {
        ...state.player,
        currentFocus: nextFocus,
      },
      availableJobs: state.availableJobs.map((offer) =>
        offer.id === jobId ? rejectedJob : offer,
      ),
    },
  };
}

export const QUICK_RECOVERY_WEEKS = 4;

/** Records the company and a quick recovery (a job found soon after being fired). */
function trackAcceptedJob(state: CareerRunState, job: Job): RunStats {
  let stats = recordCompanyWorked(state.stats, job.company);
  const firedWeek = getRunStat(stats, "firedWeek");
  if (
    getRunStat(stats, "hasBeenFired") > 0 &&
    state.currentWeek - firedWeek <= QUICK_RECOVERY_WEEKS
  ) {
    stats = bumpRunStat(stats, "quickRecoveries");
    stats = { ...stats, hasBeenFired: 0 };
  }
  return stats;
}

export function acceptJobOffer<T extends CareerRunState>(
  state: T,
  jobId: string,
  rng: () => number = Math.random,
): AcceptJobOfferResult<T> {
  const job = state.availableJobs.find((offer) => offer.id === jobId);
  if (!job) {
    return { ok: false, error: "jobNotFound" };
  }

  if (job.applicationStatus !== "offered") {
    return { ok: false, error: "offerNotPending" };
  }

  const cleanJob: Job = {
    ...job,
    isBookmarked: false,
    applicationStatus: undefined,
  };

  const nextPlayer: Player = {
    ...state.player,
    currentJobTenure: 0,
  };

  const initialTask = generateTask(nextPlayer, cleanJob, rng);

  const nextState = updateRunPeakMetrics(
    {
      ...state,
      player: nextPlayer,
      currentJob: cleanJob,
      currentJobTask: initialTask,
      currentJobMissedTasks: 0,
      currentJobCompletedTasks: 0,
      promotionCooldownWeeks: 0,
      pendingConversionOffer: null,
      stats: trackAcceptedJob(state, cleanJob),
      availableJobs: state.availableJobs.filter((offer) => offer.id !== jobId),
      runLog: appendRunLogEntry(
        state.runLog,
        createJobStartedLog(state.currentWeek, {
          company: cleanJob.company,
          seniority: cleanJob.seniorityLevel,
          title: cleanJob.title,
        }),
      ),
    },
    cleanJob,
  );

  return {
    ok: true,
    job: cleanJob,
    state: nextState,
  };
}

export function declineJobOffer<T extends CareerRunState>(
  state: T,
  jobId: string,
): DeclineJobOfferResult<T> {
  const job = state.availableJobs.find((offer) => offer.id === jobId);
  if (!job) {
    return { ok: false, error: "jobNotFound" };
  }

  if (job.applicationStatus !== "offered") {
    return { ok: false, error: "offerNotPending" };
  }

  const declinedJob: Job = { ...job, applicationStatus: "declined" };
  return {
    ok: true,
    job: declinedJob,
    state: {
      ...state,
      availableJobs: state.availableJobs.map((offer) =>
        offer.id === jobId ? declinedJob : offer,
      ),
    },
  };
}
