import type { Job } from "../../gameEngine/interfaces/Job";
import type { Player } from "../../gameEngine/interfaces/Player";
import {
  acceptJobOffer as acceptJobOfferTransition,
  applyToJobOffer as applyToJobOfferTransition,
  declineJobOffer as declineJobOfferTransition,
} from "../../gameEngine/jobApplications";
import {
  acceptConversionOffer as acceptConversionOfferTransition,
  claimJobTaskReward as claimJobTaskRewardTransition,
  declineConversionOffer as declineConversionOfferTransition,
  requestPromotion as requestPromotionTransition,
  workOnJobTask as workOnJobTaskTransition,
  crunchJobTask as crunchJobTaskTransition,
} from "../../gameEngine/jobEngine";
import { checkImmediateCareerGoalVictory } from "../../gameEngine/careerLifecycle";
import { appendRunLogEntry, createJobEndedLog } from "../../gameEngine/runLog";
import { getMaxAvailableJobsAmountPossible } from "../../gameEngine/getMaxAvailableJobsAmountPossible";
import { lookForJobs } from "../../gameEngine/jobsGeneration";
import type {
  ActionResult,
  ApplyJobActionResult,
  ClaimTaskActionResult,
  ConversionActionResult,
  RequestPromotionActionResult,
  WorkTaskActionResult,
} from "../actionResults";
import {
  notifyAchievementUnlocks,
  notifySkillGains,
  notifyWorkSession,
  toAchievementPatch,
  type GameSliceCreator,
} from "./shared";
import { emitFeedback } from "../../feedback/feedbackBus";
import { FEEDBACK_ANCHORS } from "../../feedback/feedbackAnchors";
import i18n from "../../i18n/config";

/** Career & job actions: job market, job tasks, promotions and conversion offers. */
export interface CareerSlice {
  applyToJob: (jobId: string) => ApplyJobActionResult;
  acceptJobOffer: (jobId: string) => ActionResult;
  declineJobOffer: (jobId: string) => ActionResult;
  updateJobSearchResults: (player: Player) => ActionResult;
  toggleBookmarkJob: (jobId: string) => ActionResult;
  quitJob: () => ActionResult;
  addProgressToCurrentJobTask: (bonusProgress?: number) => WorkTaskActionResult;
  crunchCurrentJobTask: (bonusProgress?: number) => WorkTaskActionResult;
  claimJobTaskRewards: () => ClaimTaskActionResult;
  requestPromotion: () => RequestPromotionActionResult;
  acceptConversionOffer: () => ConversionActionResult;
  declineConversionOffer: () => ConversionActionResult;
}

export const createCareerSlice: GameSliceCreator<CareerSlice> = (set, get) => ({
  applyToJob: (jobId: string): ApplyJobActionResult => {
    const result = applyToJobOfferTransition(get(), jobId);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({
      player: result.state.player,
      availableJobs: result.state.availableJobs,
    });
    if (result.accepted) {
      emitFeedback([{ type: "jobOffer", company: result.job.company }]);
      return {
        success: true,
        accepted: true,
        job: result.job,
        odds: result.odds,
      };
    }
    emitFeedback([
      {
        type: "jobRejected",
        company: result.job.company,
        focusLoss: result.focusPenalty,
        gap: result.biggestGap.kind,
      },
    ]);
    return {
      success: true,
      accepted: false,
      job: result.job,
      odds: result.odds,
      focusPenalty: result.focusPenalty,
      biggestGap: result.biggestGap,
    };
  },

  acceptJobOffer: (jobId: string): ActionResult => {
    const result = acceptJobOfferTransition(get(), jobId);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const checked = checkImmediateCareerGoalVictory(result.state);
    const { patch, newlyUnlocked } = toAchievementPatch(checked.state);
    set(patch);
    notifyAchievementUnlocks(newlyUnlocked);
    const acceptedJob = result.job;
    const translatedTitle = acceptedJob.titleKey
      ? i18n.t(acceptedJob.titleKey, {
          ...acceptedJob.titleParams,
          defaultValue: acceptedJob.title,
        })
      : acceptedJob.title;
    const translatedSeniority = i18n.t(
      `jobs:templates.levels.${acceptedJob.seniorityLevel}`,
      { defaultValue: acceptedJob.seniorityLevel },
    );
    emitFeedback([{
      type: "hired",
      company: acceptedJob.company,
      seniority: translatedSeniority,
      title: translatedTitle,
    }]);
    return { success: true };
  },

  declineJobOffer: (jobId: string): ActionResult => {
    const result = declineJobOfferTransition(get(), jobId);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({ availableJobs: result.state.availableJobs });
    emitFeedback([{ type: "jobDeclined", company: result.job.company }]);
    return { success: true };
  },

  updateJobSearchResults: (player: Player): ActionResult => {
    const state = get();
    if (state.currentJobSearchTries >= player.maxJobSearchTries) {
      emitFeedback([{ type: "error", code: "maxSearchTriesReached" }]);
      return { success: false, error: "maxSearchTriesReached" };
    }
    if (state.availableJobs.length >= getMaxAvailableJobsAmountPossible()) {
      return { success: false, error: "maxAvailableJobsReached" };
    }
    const newJobs: Job[] = lookForJobs(
      player,
      state.availableJobs,
      state.currentJob,
      Math.random,
      state.activeModifiers,
    );
    if (newJobs.length === 0) {
      return { success: false, error: "maxAvailableJobsReached" };
    }
    set({
      availableJobs: [...state.availableJobs, ...newJobs],
      currentJobSearchTries: state.currentJobSearchTries + 1,
    });
    return { success: true };
  },

  toggleBookmarkJob: (jobId: string): ActionResult => {
    const state = get();
    const targetJob = state.availableJobs.find((job) => job.id === jobId);
    const bookmarkedCount = state.availableJobs.filter(
      (job) => job.isBookmarked,
    ).length;
    if (
      bookmarkedCount >= state.player.bookmarkedJobsLimit &&
      !targetJob?.isBookmarked
    ) {
      emitFeedback([{ type: "error", code: "bookmarkedJobsLimitReached" }]);
      return { success: false, error: "bookmarkedJobsLimitReached" };
    }
    set({
      availableJobs: state.availableJobs.map((job) =>
        job.id === jobId ? { ...job, isBookmarked: !job.isBookmarked } : job,
      ),
    });
    return { success: true };
  },

  quitJob: (): ActionResult => {
    const state = get();
    if (!state.currentJob) {
      emitFeedback([{ type: "error", code: "noActiveJob" }]);
      return { success: false, error: "noActiveJob" };
    }
    set({
      currentJob: null,
      currentJobTask: null,
      currentJobMissedTasks: 0,
      currentJobCompletedTasks: 0,
      promotionCooldownWeeks: 0,
      pendingConversionOffer: null,
      player: {
        ...state.player,
        currentJobTenure: undefined,
      },
      runLog: appendRunLogEntry(
        state.runLog,
        createJobEndedLog(state.currentWeek, {
          company: state.currentJob.company,
          seniority: state.currentJob.seniorityLevel,
          reason: "quit",
        }),
      ),
    });
    emitFeedback([{ type: "jobQuit" }]);
    return { success: true };
  },

  addProgressToCurrentJobTask: (bonusProgress = 0): WorkTaskActionResult => {
    const result = workOnJobTaskTransition(get(), bonusProgress);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({
      player: result.state.player,
      currentJobTask: result.state.currentJobTask,
    });
    notifyWorkSession({
      energySpent: result.energySpent,
      progressAdded: result.progressAdded,
      anchor: FEEDBACK_ANCHORS.currentJobTask,
    });
    if (result.wasCritical) {
      emitFeedback([{ type: "crit", amount: result.critBonus, anchor: FEEDBACK_ANCHORS.currentJobTask }]);
    }
    if (result.isCompleted) {
      emitFeedback([{ type: "taskComplete" }]);
    }
    return {
      success: true,
      progressAdded: result.progressAdded,
      bonusProgress: result.bonusProgress,
      wasCritical: result.wasCritical,
      critBonus: result.critBonus,
      energySpent: result.energySpent,
      isCompleted: result.isCompleted,
      sessionsCompleted: result.sessionsCompleted,
      critSessions: result.critSessions,
    };
  },

  crunchCurrentJobTask: (bonusProgress = 0): WorkTaskActionResult => {
    const result = crunchJobTaskTransition(get(), bonusProgress);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({
      player: result.state.player,
      currentJobTask: result.state.currentJobTask,
    });
    notifyWorkSession({
      energySpent: result.energySpent,
      progressAdded: result.progressAdded,
      anchor: FEEDBACK_ANCHORS.currentJobTask,
    });
    if (result.wasCritical) {
      emitFeedback([{ type: "crit", amount: result.critBonus, anchor: FEEDBACK_ANCHORS.currentJobTask }]);
    }
    if (result.isCompleted) {
      emitFeedback([{ type: "taskComplete" }]);
    }
    return {
      success: true,
      progressAdded: result.progressAdded,
      bonusProgress: result.bonusProgress,
      wasCritical: result.wasCritical,
      critBonus: result.critBonus,
      energySpent: result.energySpent,
      isCompleted: result.isCompleted,
      sessionsCompleted: result.sessionsCompleted,
      critSessions: result.critSessions,
    };
  },

  claimJobTaskRewards: (): ClaimTaskActionResult => {
    const result = claimJobTaskRewardTransition(get());
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const { patch, newlyUnlocked } = toAchievementPatch(result.state);
    set(patch);
    notifyAchievementUnlocks(newlyUnlocked);
    emitFeedback([{
      type: "taskClaimed",
      xp: result.totalXp,
      bonusXp: result.bonusXp,
      learningBonusPercent: result.learningBonusPercent,
      softSkills: result.softSkillsGained,
      learningSkills: result.learningSkillsGained,
    }]);
    notifySkillGains(result.skillsGained);
    if (result.leveledUp) {
      emitFeedback([{ type: "levelUp", level: result.state.player.level }]);
    }
    return {
      success: true,
      baseXp: result.baseXp,
      bonusXp: result.bonusXp,
      totalXp: result.totalXp,
      learningBonusPercent: result.learningBonusPercent,
      softSkillsGained: result.softSkillsGained,
      learningSkillsGained: result.learningSkillsGained,
      leveledUp: result.leveledUp,
      programmingSkillsGained: result.programmingSkillsGained,
      skillsGained: result.skillsGained,
    };
  },

  requestPromotion: (): RequestPromotionActionResult => {
    const result = requestPromotionTransition(get());
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const checked = result.approved
      ? checkImmediateCareerGoalVictory(result.state)
      : { state: result.state };
    const { patch, newlyUnlocked } = toAchievementPatch(checked.state);
    set(patch);
    notifyAchievementUnlocks(newlyUnlocked);
    if (result.approved) {
      emitFeedback([{
        type: "promoted",
        company: result.promotedJob.company,
        salaryRaise: result.salaryRaise,
      }]);
      return {
        success: true,
        approved: true,
        promotedJob: result.promotedJob,
        salaryRaise: result.salaryRaise,
        approvalChancePercent: result.approvalChancePercent,
      };
    }
    emitFeedback([{ type: "promotionDenied", cooldownWeeks: result.cooldownWeeks }]);
    return {
      success: true,
      approved: false,
      cooldownWeeks: result.cooldownWeeks,
      approvalChancePercent: result.approvalChancePercent,
    };
  },

  acceptConversionOffer: (): ConversionActionResult => {
    const result = acceptConversionOfferTransition(get());
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const checked = checkImmediateCareerGoalVictory(result.state);
    const { patch, newlyUnlocked } = toAchievementPatch(checked.state);
    set(patch);
    notifyAchievementUnlocks(newlyUnlocked);
    emitFeedback([{
      type: "promoted",
      company: result.offer.company,
      salaryRaise: result.offer.salaryRaise,
    }]);
    return { success: true, offer: result.offer };
  },

  declineConversionOffer: (): ConversionActionResult => {
    const result = declineConversionOfferTransition(get());
    if (!result.ok) {
      return { success: false, error: result.error };
    }
    set({ pendingConversionOffer: result.state.pendingConversionOffer });
    return { success: true, offer: result.offer };
  },
});
