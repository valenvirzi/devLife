import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Player } from "../gameEngine/interfaces/Player";
import type { Task } from "../gameEngine/interfaces/Task";
import type { Course } from "../gameEngine/interfaces/Course";
import type { PassiveItem, ShopItem } from "../gameEngine/interfaces/Item";
import { ALL_THEME_IDS, type ThemeId } from "../gameEngine/interfaces/Theme";
import type { CareerGoalId } from "../gameEngine/interfaces/CareerGoal";
import type { CareerScorecard } from "../gameEngine/interfaces/CareerScorecard";
import type { ConversionOffer, Job } from "../gameEngine/interfaces/Job";
import type {
  AppliedRandomEventSummary,
  RandomEventChoiceId,
} from "../gameEngine/interfaces/RandomEvent";
import type { PerkDefinition } from "../gameEngine/interfaces/Perk";
import {
  openPerkDraft as openPerkDraftTransition,
  selectPerk as selectPerkTransition,
  type PerkDraftErrorCode,
} from "../gameEngine/perks";
import { lookForJobs } from "../gameEngine/jobsGeneration";
import { generateTask } from "../gameEngine/taskGeneration";
import {
  acceptJobOffer as acceptJobOfferTransition,
  applyToJobOffer as applyToJobOfferTransition,
  declineJobOffer as declineJobOfferTransition,
  type ApplicationGap,
  type JobApplicationOdds,
} from "../gameEngine/jobApplications";
import {
  acceptConversionOffer as acceptConversionOfferTransition,
  claimJobTaskReward as claimJobTaskRewardTransition,
  declineConversionOffer as declineConversionOfferTransition,
  requestPromotion as requestPromotionTransition,
  workOnJobTask as workOnJobTaskTransition,
  type TaskRewardBreakdown,
} from "../gameEngine/jobEngine";
import { getMaxAvailableJobsAmountPossible } from "../gameEngine/getMaxAvailableJobsAmountPossible";
import {
  advanceWeek as advanceWeekTransition,
  type WeekRecap,
} from "../gameEngine/advanceWeek";
import {
  decompress as decompressTransition,
  type DecompressErrorCode,
} from "../gameEngine/decompress";
import {
  claimCourseFinalProjectRewards as claimCourseFinalProjectRewardsTransition,
  dropCurrentCourse as dropCurrentCourseTransition,
  enrollInCourse as enrollInCourseTransition,
  workOnCourseFinalProject as workOnCourseFinalProjectTransition,
} from "../gameEngine/courseEngine";
import {
  buyShopItem as buyShopItemTransition,
  consumeShopItem as consumeShopItemTransition,
  sellShopItem as sellShopItemTransition,
  type BuyShopItemErrorCode,
  type ConsumeShopItemErrorCode,
  type SellShopItemErrorCode,
} from "../gameEngine/shopEngine";
import {
  resolveRandomEventChoice,
  type ResolveRandomEventErrorCode,
} from "../gameEngine/randomEvents";
import {
  appendScorecardToHistory,
  checkImmediateCareerGoalVictory,
  continueEndlessMode as continueEndlessModeTransition,
  enterCareerSetup as enterCareerSetupTransition,
  startNewCareer as startNewCareerTransition,
  updateRunPeakMetrics,
} from "../gameEngine/careerLifecycle";
import {
  createInitialPersistedState,
  resetCareerRunState,
  type InitialRunOptions,
  type PersistedGameState,
  type SupportedLanguage,
} from "../gameEngine/initialRun";
import {
  GAME_STORAGE_KEY,
  PERSISTENCE_VERSION,
  createVersionedPersistStorage,
  extractPersistedState,
  mergePersistedState,
  migratePersistedState,
} from "../gameEngine/persistence";
import {
  evaluateThemeUnlocks,
  isValidThemeId,
} from "../gameEngine/themeUnlocks";
import { THEMES } from "../data/themes";
import i18n from "../i18n/config";
import { toast } from "./useToastStore";

function notifyThemeUnlocks(newlyUnlocked: readonly ThemeId[]): void {
  for (const themeId of newlyUnlocked) {
    const themeDef = THEMES[themeId];
    if (!themeDef) continue;
    const themeName = i18n.t(themeDef.nameKey, {
      defaultValue: themeDef.name,
    });
    toast.success(
      i18n.t("themes.unlockedToast", {
        theme: themeName,
        defaultValue: `Theme unlocked: ${themeName}! Check Settings to try it out.`,
      }),
    );
  }
}

export type ActionResult = { success: boolean; error?: string };

export type DecompressActionResult =
  | { success: true; energySpent: number; focusGained: number }
  | { success: false; error: DecompressErrorCode };

export type BuyItemActionResult =
  | {
      success: true;
      costPaid: number;
      replacedLifestyleItem: PassiveItem | null;
    }
  | { success: false; error: BuyShopItemErrorCode };

export type SellItemActionResult =
  | {
      success: true;
      refund: number;
      focusPenaltyApplied: number;
      isLifestyleDowngrade: boolean;
    }
  | { success: false; error: SellShopItemErrorCode };

export type ConsumeItemActionResult =
  | {
      success: true;
      energyDelta: number;
      focusDelta: number;
      remainingQuantity: number;
    }
  | { success: false; error: ConsumeShopItemErrorCode };

export type ApplyJobActionResult =
  | { success: true; accepted: true; job: Job; odds: JobApplicationOdds }
  | {
      success: true;
      accepted: false;
      job: Job;
      odds: JobApplicationOdds;
      focusPenalty: number;
      biggestGap: ApplicationGap;
    }
  | { success: false; error: string };

export type WorkTaskActionResult =
  | {
      success: true;
      progressAdded: number;
      bonusProgress: number;
      wasCritical: boolean;
      critBonus: number;
      energySpent: number;
      isCompleted: boolean;
    }
  | { success: false; error: string };

export type WorkProjectActionResult =
  | {
      success: true;
      progressAdded: number;
      bonusProgressApplied: number;
      wasCritical: boolean;
      critBonus: number;
      energySpent: number;
      isCompleted: boolean;
    }
  | { success: false; error: string };

export type OpenPerkDraftActionResult =
  | { success: true; draft: PerkDefinition[] }
  | { success: false; error: PerkDraftErrorCode };

export type SelectPerkActionResult =
  | { success: true; perk: PerkDefinition; stackCount: number }
  | { success: false; error: PerkDraftErrorCode };

export type ClaimTaskActionResult =
  | ({
      success: true;
      leveledUp: boolean;
    } & TaskRewardBreakdown)
  | { success: false; error: string };

export type RequestPromotionActionResult =
  | {
      success: true;
      approved: true;
      promotedJob: Job;
      salaryRaise: number;
      approvalChancePercent: number;
    }
  | {
      success: true;
      approved: false;
      cooldownWeeks: number;
      approvalChancePercent: number;
    }
  | { success: false; error: string };

export type ConversionActionResult =
  | { success: true; offer: ConversionOffer }
  | { success: false; error: string };

export type ResolveRandomEventActionResult =
  | { success: true; summary: AppliedRandomEventSummary }
  | { success: false; error: ResolveRandomEventErrorCode };

export interface GameState extends PersistedGameState {
  // Ephemeral Run UI State (not persisted)
  lastWeekRecap: WeekRecap | null;
  isPerkDraftModalOpen: boolean;

  // Game Logic
  setIsFirstTime: (isFirstTime: boolean) => void;
  setHasReadStorageWarning: (hasRead: boolean) => void;
  changePlayerName: (name: string) => void;
  setPlayer: (player: Player) => void;
  advanceWeek: () => WeekRecap;
  dismissWeekRecap: () => void;
  openPerkDraftModal: () => OpenPerkDraftActionResult;
  closePerkDraftModal: () => void;
  selectPerk: (perkId: string) => SelectPerkActionResult;
  resolveRandomEvent: (
    choiceId: RandomEventChoiceId,
  ) => ResolveRandomEventActionResult;
  decompress: () => DecompressActionResult;
  applyToJob: (jobId: string) => ApplyJobActionResult;
  acceptJobOffer: (jobId: string) => ActionResult;
  declineJobOffer: (jobId: string) => ActionResult;
  updateJobSearchResults: (player: Player) => ActionResult;
  toggleBookmarkJob: (jobId: string) => ActionResult;
  startJob: (job: Job) => ActionResult;
  quitJob: () => ActionResult;
  generateNewJobTask: () => void;
  addProgressToCurrentJobTask: (bonusProgress?: number) => WorkTaskActionResult;
  claimJobTaskRewards: () => ClaimTaskActionResult;
  requestPromotion: () => RequestPromotionActionResult;
  acceptConversionOffer: () => ConversionActionResult;
  declineConversionOffer: () => ConversionActionResult;
  enrollInCourse: (course: Course) => ActionResult;
  dropCurrentCourse: () => ActionResult;
  addProgressToCurrentCourseFinalProject: (
    bonusProgress?: number,
  ) => WorkProjectActionResult;
  claimCompletedCourseRewards: () => ActionResult;
  consumeItem: (shopItem: ShopItem) => ConsumeItemActionResult;
  buyItem: (shopItem: ShopItem) => BuyItemActionResult;
  sellItem: (shopItem: ShopItem) => SellItemActionResult;

  resetGame: (options?: InitialRunOptions) => void;
  startNewCareer: (options: {
    playerName: string;
    careerGoalId: CareerGoalId;
  }) => void;
  enterCareerSetup: () => void;
  continueEndlessMode: () => ActionResult;
  recordCareerScorecard: (scorecard: CareerScorecard) => void;

  // Settings & Cross-run Meta
  setLanguage: (language: SupportedLanguage) => void;
  setTheme: (themeId: ThemeId) => void;
  unlockTheme: (themeId: ThemeId) => void;
  unlockAllThemes: () => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...createInitialPersistedState(),
      lastWeekRecap: null,
      isPerkDraftModalOpen: false,

      // Game Logic
      setIsFirstTime: (isFirstTime) => set({ isFirstTime }),
      setHasReadStorageWarning: (hasRead) =>
        set({ hasReadStorageWarning: hasRead }),
      changePlayerName: (name) =>
        set((state) => ({ player: { ...state.player, name } })),
      setPlayer: (player) => set({ player }),

      advanceWeek: () => {
        const { state: nextState, recap } = advanceWeekTransition(get());
        if (recap.blockedByPendingEvent || recap.blockedByRunEnd) {
          return recap;
        }
        const { state: unlockedState, newlyUnlocked } =
          evaluateThemeUnlocks(nextState);
        set({
          player: unlockedState.player,
          currentWeek: unlockedState.currentWeek,
          currentJobSearchTries: unlockedState.currentJobSearchTries,
          currentJob: unlockedState.currentJob,
          currentJobTask: unlockedState.currentJobTask,
          currentJobMissedTasks: unlockedState.currentJobMissedTasks,
          currentJobCompletedTasks: unlockedState.currentJobCompletedTasks,
          promotionCooldownWeeks: unlockedState.promotionCooldownWeeks,
          pendingConversionOffer: unlockedState.pendingConversionOffer,
          availableJobs: unlockedState.availableJobs,
          currentCourse: unlockedState.currentCourse,
          currentCourseFinalProject: unlockedState.currentCourseFinalProject,
          weeklyExpenses: unlockedState.weeklyExpenses,
          randomEvents: unlockedState.randomEvents,
          runStatus: unlockedState.runStatus,
          consecutiveZeroFocusWeeks: unlockedState.consecutiveZeroFocusWeeks,
          consecutiveDebtWeeks: unlockedState.consecutiveDebtWeeks,
          peakSeniority: unlockedState.peakSeniority,
          peakSalary: unlockedState.peakSalary,
          totalTasksCompleted: unlockedState.totalTasksCompleted,
          promotionsEarned: unlockedState.promotionsEarned,
          activeScorecard: unlockedState.activeScorecard,
          hasRecordedRunScorecard: unlockedState.hasRecordedRunScorecard,
          careerHistory: unlockedState.careerHistory,
          unlockedThemes: unlockedState.unlockedThemes,
          lastWeekRecap: unlockedState.activeScorecard ? null : recap,
          isPerkDraftModalOpen: unlockedState.activeScorecard
            ? false
            : get().isPerkDraftModalOpen,
        });
        notifyThemeUnlocks(newlyUnlocked);
        return recap;
      },
      dismissWeekRecap: () => set({ lastWeekRecap: null }),
      openPerkDraftModal: (): OpenPerkDraftActionResult => {
        const result = openPerkDraftTransition(get());
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          pendingPerkDraft: result.state.pendingPerkDraft,
          isPerkDraftModalOpen: true,
        });
        return { success: true, draft: result.draft };
      },
      closePerkDraftModal: () => set({ isPerkDraftModalOpen: false }),
      selectPerk: (perkId: string): SelectPerkActionResult => {
        const result = selectPerkTransition(get(), perkId);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
          result.state,
        );
        set({
          player: unlockedState.player,
          pendingPerkDraft: unlockedState.pendingPerkDraft,
          unlockedThemes: unlockedState.unlockedThemes,
          isPerkDraftModalOpen: false,
        });
        notifyThemeUnlocks(newlyUnlocked);
        return {
          success: true,
          perk: result.perk,
          stackCount: result.stackCount,
        };
      },
      resolveRandomEvent: (
        choiceId: RandomEventChoiceId,
      ): ResolveRandomEventActionResult => {
        const result = resolveRandomEventChoice(get(), choiceId);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        const checked = checkImmediateCareerGoalVictory(result.state);
        const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
          checked.state,
        );
        set({
          player: unlockedState.player,
          currentJob: unlockedState.currentJob,
          currentJobTask: unlockedState.currentJobTask,
          currentCourseFinalProject: unlockedState.currentCourseFinalProject,
          availableJobs: unlockedState.availableJobs,
          currentJobSearchTries: unlockedState.currentJobSearchTries,
          randomEvents: unlockedState.randomEvents,
          peakSeniority: unlockedState.peakSeniority,
          peakSalary: unlockedState.peakSalary,
          runStatus: unlockedState.runStatus,
          activeScorecard: unlockedState.activeScorecard,
          hasRecordedRunScorecard: unlockedState.hasRecordedRunScorecard,
          careerHistory: unlockedState.careerHistory,
          unlockedThemes: unlockedState.unlockedThemes,
        });
        notifyThemeUnlocks(newlyUnlocked);
        return {
          success: true,
          summary: result.summary,
        };
      },
      decompress: (): DecompressActionResult => {
        const result = decompressTransition(get());
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({ player: result.state.player });
        return {
          success: true,
          energySpent: result.energySpent,
          focusGained: result.focusGained,
        };
      },
      applyToJob: (jobId: string): ApplyJobActionResult => {
        const result = applyToJobOfferTransition(get(), jobId);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          player: result.state.player,
          availableJobs: result.state.availableJobs,
        });
        if (result.accepted) {
          return {
            success: true,
            accepted: true,
            job: result.job,
            odds: result.odds,
          };
        }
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
          return { success: false, error: result.error };
        }
        const checked = checkImmediateCareerGoalVictory(result.state);
        const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
          checked.state,
        );
        set({
          player: unlockedState.player,
          currentJob: unlockedState.currentJob,
          currentJobTask: unlockedState.currentJobTask,
          currentJobMissedTasks: unlockedState.currentJobMissedTasks,
          currentJobCompletedTasks: unlockedState.currentJobCompletedTasks,
          promotionCooldownWeeks: unlockedState.promotionCooldownWeeks,
          pendingConversionOffer: unlockedState.pendingConversionOffer,
          availableJobs: unlockedState.availableJobs,
          peakSeniority: unlockedState.peakSeniority,
          peakSalary: unlockedState.peakSalary,
          runStatus: unlockedState.runStatus,
          activeScorecard: unlockedState.activeScorecard,
          hasRecordedRunScorecard: unlockedState.hasRecordedRunScorecard,
          careerHistory: unlockedState.careerHistory,
          unlockedThemes: unlockedState.unlockedThemes,
        });
        notifyThemeUnlocks(newlyUnlocked);
        return { success: true };
      },
      declineJobOffer: (jobId: string): ActionResult => {
        const result = declineJobOfferTransition(get(), jobId);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          availableJobs: result.state.availableJobs,
        });
        return { success: true };
      },
      updateJobSearchResults: (player: Player): ActionResult => {
        let result: ActionResult = { success: false };
        set((state) => {
          if (state.currentJobSearchTries >= player.maxJobSearchTries) {
            result = { success: false, error: "maxSearchTriesReached" };
            return {};
          } else if (
            state.availableJobs.length >= getMaxAvailableJobsAmountPossible()
          ) {
            result = { success: false, error: "maxAvailableJobsReached" };
            return {};
          } else {
            const newJobs: Job[] = lookForJobs(
              player,
              state.availableJobs,
              state.currentJob,
            );
            if (newJobs.length === 0) {
              result = { success: false, error: "maxAvailableJobsReached" };
              return {};
            }
            result = { success: true };
            return {
              availableJobs: [...state.availableJobs, ...newJobs],
              currentJobSearchTries: state.currentJobSearchTries + 1,
            };
          }
        });
        return result;
      },
      toggleBookmarkJob: (jobId: string): ActionResult => {
        let result: ActionResult = { success: false };
        set((state) => {
          if (
            state.availableJobs.filter((job) => job.isBookmarked).length >=
              state.player.bookmarkedJobsLimit &&
            !state.availableJobs.find((job) => job.id === jobId)?.isBookmarked
          ) {
            result = { success: false, error: "bookmarkedJobsLimitReached" };
            return {};
          } else {
            const updatedJobs = state.availableJobs.map((job) => {
              if (job.id === jobId) {
                return {
                  ...job,
                  isBookmarked: !job.isBookmarked,
                };
              }
              return job;
            });
            result = { success: true };
            return {
              availableJobs: updatedJobs,
            };
          }
        });
        return result;
      },
      startJob: (job): ActionResult => {
        let newlyUnlockedThemes: ThemeId[] = [];
        set((state) => {
          const cleanJob: Job = {
            ...job,
            isBookmarked: false,
            applicationStatus: undefined,
          };
          const nextPlayer: Player = {
            ...state.player,
            currentJobTenure: 0,
          };
          const updated = updateRunPeakMetrics(
            {
              ...state,
              player: nextPlayer,
              currentJob: cleanJob,
              currentJobTask: generateTask(nextPlayer, cleanJob),
              currentJobMissedTasks: 0,
              currentJobCompletedTasks: 0,
              promotionCooldownWeeks: 0,
              pendingConversionOffer: null,
              availableJobs: state.availableJobs.filter(
                (offer) => offer.id !== job.id,
              ),
            },
            cleanJob,
          );
          const checked = checkImmediateCareerGoalVictory(updated);
          const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
            checked.state,
          );
          newlyUnlockedThemes = newlyUnlocked;
          return {
            player: unlockedState.player,
            currentJob: unlockedState.currentJob,
            currentJobTask: unlockedState.currentJobTask,
            currentJobMissedTasks: unlockedState.currentJobMissedTasks,
            currentJobCompletedTasks: unlockedState.currentJobCompletedTasks,
            promotionCooldownWeeks: unlockedState.promotionCooldownWeeks,
            pendingConversionOffer: unlockedState.pendingConversionOffer,
            availableJobs: unlockedState.availableJobs,
            peakSeniority: unlockedState.peakSeniority,
            peakSalary: unlockedState.peakSalary,
            runStatus: unlockedState.runStatus,
            activeScorecard: unlockedState.activeScorecard,
            hasRecordedRunScorecard: unlockedState.hasRecordedRunScorecard,
            careerHistory: unlockedState.careerHistory,
            unlockedThemes: unlockedState.unlockedThemes,
          };
        });
        notifyThemeUnlocks(newlyUnlockedThemes);
        return { success: true };
      },
      quitJob: (): ActionResult => {
        const state = get();
        if (!state.currentJob) {
          return { success: false, error: "noActiveJob" };
        }
        set((state) => ({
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
        }));
        return { success: true };
      },
      generateNewJobTask: () =>
        set((state) => {
          if (!state.currentJob) {
            return { currentJobTask: null };
          } else {
            const newTask: Task = generateTask(state.player, state.currentJob);
            return { currentJobTask: newTask };
          }
        }),
      addProgressToCurrentJobTask: (
        bonusProgress = 0,
      ): WorkTaskActionResult => {
        const result = workOnJobTaskTransition(get(), bonusProgress);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          player: result.state.player,
          currentJobTask: result.state.currentJobTask,
        });
        return {
          success: true,
          progressAdded: result.progressAdded,
          bonusProgress: result.bonusProgress,
          wasCritical: result.wasCritical,
          critBonus: result.critBonus,
          energySpent: result.energySpent,
          isCompleted: result.isCompleted,
        };
      },
      claimJobTaskRewards: (): ClaimTaskActionResult => {
        const result = claimJobTaskRewardTransition(get());
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
          result.state,
        );
        set({
          player: unlockedState.player,
          currentJobTask: unlockedState.currentJobTask,
          currentJobCompletedTasks: unlockedState.currentJobCompletedTasks,
          totalTasksCompleted: unlockedState.totalTasksCompleted,
          unlockedThemes: unlockedState.unlockedThemes,
        });
        notifyThemeUnlocks(newlyUnlocked);
        return {
          success: true,
          baseXp: result.baseXp,
          bonusXp: result.bonusXp,
          totalXp: result.totalXp,
          learningBonusPercent: result.learningBonusPercent,
          softSkillsGained: result.softSkillsGained,
          learningSkillsGained: result.learningSkillsGained,
          leveledUp: result.leveledUp,
        };
      },
      requestPromotion: (): RequestPromotionActionResult => {
        const result = requestPromotionTransition(get());
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        const checked = result.approved
          ? checkImmediateCareerGoalVictory(result.state)
          : { state: result.state };
        const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
          checked.state,
        );
        set({
          player: unlockedState.player,
          currentJob: unlockedState.currentJob,
          currentJobTask: unlockedState.currentJobTask,
          currentJobMissedTasks: unlockedState.currentJobMissedTasks,
          currentJobCompletedTasks: unlockedState.currentJobCompletedTasks,
          promotionsEarned: unlockedState.promotionsEarned,
          peakSeniority: unlockedState.peakSeniority,
          peakSalary: unlockedState.peakSalary,
          promotionCooldownWeeks: unlockedState.promotionCooldownWeeks,
          pendingConversionOffer: unlockedState.pendingConversionOffer,
          availableJobs: unlockedState.availableJobs,
          runStatus: unlockedState.runStatus,
          activeScorecard: unlockedState.activeScorecard,
          hasRecordedRunScorecard: unlockedState.hasRecordedRunScorecard,
          careerHistory: unlockedState.careerHistory,
          unlockedThemes: unlockedState.unlockedThemes,
        });
        notifyThemeUnlocks(newlyUnlocked);
        if (result.approved) {
          return {
            success: true,
            approved: true,
            promotedJob: result.promotedJob,
            salaryRaise: result.salaryRaise,
            approvalChancePercent: result.approvalChancePercent,
          };
        }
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
          return { success: false, error: result.error };
        }
        const checked = checkImmediateCareerGoalVictory(result.state);
        const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
          checked.state,
        );
        set({
          player: unlockedState.player,
          currentJob: unlockedState.currentJob,
          currentJobTask: unlockedState.currentJobTask,
          currentJobMissedTasks: unlockedState.currentJobMissedTasks,
          currentJobCompletedTasks: unlockedState.currentJobCompletedTasks,
          promotionsEarned: unlockedState.promotionsEarned,
          peakSeniority: unlockedState.peakSeniority,
          peakSalary: unlockedState.peakSalary,
          promotionCooldownWeeks: unlockedState.promotionCooldownWeeks,
          pendingConversionOffer: unlockedState.pendingConversionOffer,
          availableJobs: unlockedState.availableJobs,
          runStatus: unlockedState.runStatus,
          activeScorecard: unlockedState.activeScorecard,
          hasRecordedRunScorecard: unlockedState.hasRecordedRunScorecard,
          careerHistory: unlockedState.careerHistory,
          unlockedThemes: unlockedState.unlockedThemes,
        });
        notifyThemeUnlocks(newlyUnlocked);
        return { success: true, offer: result.offer };
      },
      declineConversionOffer: (): ConversionActionResult => {
        const result = declineConversionOfferTransition(get());
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          pendingConversionOffer: result.state.pendingConversionOffer,
        });
        return { success: true, offer: result.offer };
      },
      enrollInCourse: (course): ActionResult => {
        const result = enrollInCourseTransition(get(), course);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          player: result.state.player,
          currentCourse: result.state.currentCourse,
          currentCourseFinalProject: result.state.currentCourseFinalProject,
        });
        return { success: true };
      },
      dropCurrentCourse: (): ActionResult => {
        const result = dropCurrentCourseTransition(get());
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          currentCourse: result.state.currentCourse,
          currentCourseFinalProject: result.state.currentCourseFinalProject,
        });
        return { success: true };
      },
      addProgressToCurrentCourseFinalProject: (
        bonusProgress = 0,
      ): WorkProjectActionResult => {
        const result = workOnCourseFinalProjectTransition(get(), bonusProgress);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          player: result.state.player,
          currentCourseFinalProject: result.state.currentCourseFinalProject,
        });
        return {
          success: true,
          progressAdded: result.progressAdded,
          bonusProgressApplied: result.bonusProgressApplied,
          wasCritical: result.wasCritical,
          critBonus: result.critBonus,
          energySpent: result.energySpent,
          isCompleted: result.isCompleted,
        };
      },
      claimCompletedCourseRewards: (): ActionResult => {
        const result = claimCourseFinalProjectRewardsTransition(get());
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        const checked = checkImmediateCareerGoalVictory(result.state);
        const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
          checked.state,
        );
        set({
          player: unlockedState.player,
          currentCourse: unlockedState.currentCourse,
          currentCourseFinalProject: unlockedState.currentCourseFinalProject,
          runStatus: unlockedState.runStatus,
          activeScorecard: unlockedState.activeScorecard,
          hasRecordedRunScorecard: unlockedState.hasRecordedRunScorecard,
          careerHistory: unlockedState.careerHistory,
          unlockedThemes: unlockedState.unlockedThemes,
        });
        notifyThemeUnlocks(newlyUnlocked);
        return { success: true };
      },
      buyItem: (shopItem: ShopItem): BuyItemActionResult => {
        const result = buyShopItemTransition(get(), shopItem);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
          result.state,
        );
        set({
          player: unlockedState.player,
          weeklyExpenses: unlockedState.weeklyExpenses,
          unlockedThemes: unlockedState.unlockedThemes,
        });
        notifyThemeUnlocks(newlyUnlocked);
        return {
          success: true,
          costPaid: result.costPaid,
          replacedLifestyleItem: result.replacedLifestyleItem,
        };
      },
      sellItem: (shopItem: ShopItem): SellItemActionResult => {
        const result = sellShopItemTransition(get(), shopItem);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        const checked = checkImmediateCareerGoalVictory(result.state);
        const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(
          checked.state,
        );
        set({
          player: unlockedState.player,
          weeklyExpenses: unlockedState.weeklyExpenses,
          runStatus: unlockedState.runStatus,
          activeScorecard: unlockedState.activeScorecard,
          hasRecordedRunScorecard: unlockedState.hasRecordedRunScorecard,
          careerHistory: unlockedState.careerHistory,
          unlockedThemes: unlockedState.unlockedThemes,
        });
        notifyThemeUnlocks(newlyUnlocked);
        return {
          success: true,
          refund: result.refund,
          focusPenaltyApplied: result.focusPenaltyApplied,
          isLifestyleDowngrade: result.isLifestyleDowngrade,
        };
      },
      consumeItem: (shopItem: ShopItem): ConsumeItemActionResult => {
        const result = consumeShopItemTransition(get(), shopItem);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          player: result.state.player,
        });
        return {
          success: true,
          energyDelta: result.energyDelta,
          focusDelta: result.focusDelta,
          remainingQuantity: result.remainingQuantity,
        };
      },
      resetGame: (options?: InitialRunOptions) =>
        set((state) => ({
          ...resetCareerRunState(state, options),
          lastWeekRecap: null,
          isPerkDraftModalOpen: false,
        })),
      startNewCareer: (options: {
        playerName: string;
        careerGoalId: CareerGoalId;
      }) =>
        set((state) => ({
          ...startNewCareerTransition(state, options),
          lastWeekRecap: null,
          isPerkDraftModalOpen: false,
        })),
      enterCareerSetup: () =>
        set((state) => ({
          ...enterCareerSetupTransition(state),
          lastWeekRecap: null,
          isPerkDraftModalOpen: false,
        })),
      continueEndlessMode: (): ActionResult => {
        const result = continueEndlessModeTransition(get());
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          isEndlessMode: result.state.isEndlessMode,
          runStatus: result.state.runStatus,
          activeScorecard: result.state.activeScorecard,
        });
        return { success: true };
      },
      recordCareerScorecard: (scorecard: CareerScorecard) => {
        let newlyUnlockedThemes: ThemeId[] = [];
        set((state) => {
          const nextHistory = appendScorecardToHistory(
            state.careerHistory,
            scorecard,
          );
          const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks({
            ...state,
            careerHistory: nextHistory,
          });
          newlyUnlockedThemes = newlyUnlocked;
          return {
            careerHistory: nextHistory,
            unlockedThemes: unlockedState.unlockedThemes,
          };
        });
        notifyThemeUnlocks(newlyUnlockedThemes);
      },

      // Settings & Cross-run Meta
      setLanguage: (language: SupportedLanguage) => set({ language }),
      setTheme: (themeId: ThemeId) =>
        set((state) => {
          if (!isValidThemeId(themeId) || !state.unlockedThemes.includes(themeId)) {
            return state;
          }
          return { theme: themeId };
        }),
      unlockTheme: (themeId: ThemeId) =>
        set((state) => {
          if (!isValidThemeId(themeId) || state.unlockedThemes.includes(themeId)) {
            return state;
          }
          return { unlockedThemes: [...state.unlockedThemes, themeId] };
        }),
      unlockAllThemes: () =>
        set(() => ({ unlockedThemes: [...ALL_THEME_IDS] })),
    }),
    {
      name: GAME_STORAGE_KEY,
      version: PERSISTENCE_VERSION,
      storage: createVersionedPersistStorage<PersistedGameState>(
        () => localStorage,
      ),
      partialize: (state): PersistedGameState => extractPersistedState(state),
      migrate: migratePersistedState,
      merge: (persistedState, currentState) =>
        mergePersistedState(persistedState, currentState),
    },
  ),
);
