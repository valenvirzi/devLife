import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Player } from "../gameEngine/interfaces/Player";
import type { Job } from "../gameEngine/interfaces/Job";
import type { Task } from "../gameEngine/interfaces/Task";
import type { Course } from "../gameEngine/interfaces/Course";
import type { ShopItem } from "../gameEngine/interfaces/Item";
import type { ThemeId } from "../gameEngine/interfaces/Theme";
import type { CareerScorecard } from "../gameEngine/interfaces/CareerScorecard";
import type {
  AppliedRandomEventSummary,
  RandomEventChoiceId,
} from "../gameEngine/interfaces/RandomEvent";
import { lookForJobs } from "../gameEngine/jobsGeneration";
import { generateTask } from "../gameEngine/taskGeneration";
import {
  calculateUpdatedMainStat,
  updatedPlayerMainStat,
} from "../gameEngine/playerStatsFunctions";
import { addExpToPlayer } from "../gameEngine/playerExpFunctions";
import { getMaxAvailableJobsAmountPossible } from "../gameEngine/getMaxAvailableJobsAmountPossible";
import {
  advanceWeek as advanceWeekTransition,
  calculateWeeklyExpenses,
  type WeekRecap,
} from "../gameEngine/advanceWeek";
import {
  decompress as decompressTransition,
  type DecompressErrorCode,
} from "../gameEngine/decompress";
import {
  resolveRandomEventChoice,
  type ResolveRandomEventErrorCode,
} from "../gameEngine/randomEvents";
import { generateFinalProject } from "../gameEngine/finalProjectGeneration";
import { increasePlayerSkills } from "../gameEngine/playerSkillsFunctions";
import { applyItemEffectsToPlayer } from "../gameEngine/ItemEffectsFunctions";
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

export type ActionResult = { success: boolean; error?: string };

export type DecompressActionResult =
  | { success: true; energySpent: number; focusGained: number }
  | { success: false; error: DecompressErrorCode };

export type ResolveRandomEventActionResult =
  | { success: true; summary: AppliedRandomEventSummary }
  | { success: false; error: ResolveRandomEventErrorCode };

export interface GameState extends PersistedGameState {
  // Ephemeral Run UI State (not persisted)
  lastWeekRecap: WeekRecap | null;

  // Game Logic
  setIsFirstTime: (isFirstTime: boolean) => void;
  setHasReadStorageWarning: (hasRead: boolean) => void;
  changePlayerName: (name: string) => void;
  setPlayer: (player: Player) => void;
  advanceWeek: () => WeekRecap;
  dismissWeekRecap: () => void;
  resolveRandomEvent: (
    choiceId: RandomEventChoiceId,
  ) => ResolveRandomEventActionResult;
  decompress: () => DecompressActionResult;
  applyToJob: (job: Job) => void;
  updateJobSearchResults: (player: Player) => ActionResult;
  toggleBookmarkJob: (jobId: string) => ActionResult;
  startJob: (job: Job) => ActionResult;
  quitJob: () => ActionResult;
  generateNewJobTask: () => void;
  addProgressToCurrentJobTask: (bonusProgress?: number) => ActionResult;
  claimJobTaskRewards: () => ActionResult;
  enrollInCourse: (course: Course) => ActionResult;
  dropCurrentCourse: () => ActionResult;
  generateNewCourseFinalProject: () => void;
  addProgressToCurrentCourseFinalProject: (
    bonusProgress: number,
  ) => ActionResult;
  claimCompletedCourseRewards: () => ActionResult;
  consumeItem: (shopItem: ShopItem) => ActionResult;
  buyItem: (shopItem: ShopItem) => ActionResult;

  resetGame: (options?: InitialRunOptions) => void;
  recordCareerScorecard: (scorecard: CareerScorecard) => void;

  // Settings & Cross-run Meta
  setLanguage: (language: SupportedLanguage) => void;
  setTheme: (themeId: ThemeId) => void;
  unlockTheme: (themeId: ThemeId) => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...createInitialPersistedState(),
      lastWeekRecap: null,

      // Game Logic
      setIsFirstTime: (isFirstTime) => set({ isFirstTime }),
      setHasReadStorageWarning: (hasRead) =>
        set({ hasReadStorageWarning: hasRead }),
      changePlayerName: (name) =>
        set((state) => ({ player: { ...state.player, name } })),
      setPlayer: (player) => set({ player }),

      advanceWeek: () => {
        const { state: nextState, recap } = advanceWeekTransition(get());
        if (recap.blockedByPendingEvent) {
          return recap;
        }
        set({
          player: nextState.player,
          currentWeek: nextState.currentWeek,
          currentJobSearchTries: nextState.currentJobSearchTries,
          availableJobs: nextState.availableJobs,
          weeklyExpenses: nextState.weeklyExpenses,
          randomEvents: nextState.randomEvents,
          lastWeekRecap: recap,
        });
        return recap;
      },
      dismissWeekRecap: () => set({ lastWeekRecap: null }),
      resolveRandomEvent: (
        choiceId: RandomEventChoiceId,
      ): ResolveRandomEventActionResult => {
        const result = resolveRandomEventChoice(get(), choiceId);
        if (!result.ok) {
          return { success: false, error: result.error };
        }
        set({
          player: result.state.player,
          currentJob: result.state.currentJob,
          currentJobTask: result.state.currentJobTask,
          currentCourseFinalProject: result.state.currentCourseFinalProject,
          availableJobs: result.state.availableJobs,
          currentJobSearchTries: result.state.currentJobSearchTries,
          randomEvents: result.state.randomEvents,
        });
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
      // TODO: Add Job Application simulation with chance of rejection based on player stats, job requirements and other applicants + randomness.
      // Apply shouldn't automatically set the job as currentJob.

      applyToJob: (job) => set({ currentJob: job }),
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
            // TODO: Make sure that the new jobs offered are unique and not already in the availableJobs list
            const newJobs: Job[] = lookForJobs(player, state.availableJobs);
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
        set({
          currentJob: job,
          currentJobTask: null,
        });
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
      addProgressToCurrentJobTask: (bonusProgress = 0): ActionResult => {
        // TODO: Make bonusProgress come from minigame's result, and possibly from items or perks.
        let result: ActionResult = { success: false };
        set((state) => {
          if (!state.currentJobTask) {
            result = { success: false, error: "noActiveTask" };
            return {};
          } else if (
            state.currentJobTask.currentProgress >=
            state.currentJobTask.requiredProgress
          ) {
            result = { success: false, error: "taskAlreadyCompleted" };
            return {};
          } else if (
            calculateUpdatedMainStat(
              state.player.currentEnergy,
              state.currentJobTask.costPerProgress,
            ) < 0
          ) {
            result = { success: false, error: "notEnoughEnergy" };
            return {};
          } else {
            const updatedProgress =
              state.currentJobTask.currentProgress +
              state.player.programmingSkills +
              bonusProgress;
            const updatedEnergy = updatedPlayerMainStat(
              state.player.currentEnergy,
              state.player.energyMax,
              state.currentJobTask.costPerProgress,
            );
            const isCompleted =
              updatedProgress >= state.currentJobTask.requiredProgress;
            result = { success: true };
            return {
              player: {
                ...state.player,
                currentEnergy: updatedEnergy,
              },
              currentJobTask: {
                ...state.currentJobTask,
                currentProgress: isCompleted
                  ? state.currentJobTask.requiredProgress
                  : updatedProgress,
              },
            };
          }
        });
        return result;
      },
      claimJobTaskRewards: (): ActionResult => {
        let result: ActionResult = { success: false };
        set((state) => {
          if (!state.currentJobTask) {
            result = { success: false, error: "noActiveTask" };
            return {};
          } else if (
            state.currentJobTask.currentProgress <
            state.currentJobTask.requiredProgress
          ) {
            result = { success: false, error: "taskNotCompleted" };
            return {};
          } else {
            const updatedXpPlayer = addExpToPlayer(
              state.player,
              state.currentJobTask.rewardExp,
            );
            result = { success: true };
            return {
              player: {
                ...state.player,
                ...updatedXpPlayer,
              },
            };
          }
        });
        return result;
      },
      enrollInCourse: (course): ActionResult => {
        const state = get();
        if (state.player.money < course.cost) {
          return { success: false, error: "notEnoughMoney" };
        }
        set((state) => ({
          currentCourse: course,
          currentCourseFinalProject: null,
          player: {
            ...state.player,
            money: state.player.money - course.cost,
          },
        }));
        return { success: true };
      },
      dropCurrentCourse: (): ActionResult => {
        const state = get();
        if (!state.currentCourse) {
          return { success: false, error: "noActiveCourse" };
        }
        set(() => ({
          currentCourse: null,
          currentCourseFinalProject: null,
        }));
        return { success: true };
      },
      generateNewCourseFinalProject: () => {
        set((state) => {
          if (!state.currentCourse) {
            return {};
          } else {
            return {
              currentCourseFinalProject: generateFinalProject(
                state.currentCourse,
              ),
            };
          }
        });
      },
      addProgressToCurrentCourseFinalProject: (
        bonusProgress = 0,
      ): ActionResult => {
        let result: ActionResult = { success: false };
        set((state) => {
          if (!state.currentCourseFinalProject) {
            result = { success: false, error: "noActiveFinalProject" };
            return {};
          } else if (
            state.currentCourseFinalProject.currentProgress >=
            state.currentCourseFinalProject.requiredProgress
          ) {
            result = { success: false, error: "finalProjectAlreadyCompleted" };
            return {};
          } else if (
            calculateUpdatedMainStat(
              state.player.currentEnergy,
              state.currentCourse?.statImpact.energy,
            ) < 0
          ) {
            result = { success: false, error: "notEnoughEnergy" };
            return {};
          } else {
            const updatedProgress =
              state.currentCourseFinalProject.currentProgress +
              state.player.learningSkills +
              bonusProgress;
            const updatedEnergy = updatedPlayerMainStat(
              state.player.currentEnergy,
              state.player.energyMax,
              state.currentCourse?.statImpact.energy,
            );
            const isCompleted =
              updatedProgress >=
              state.currentCourseFinalProject.requiredProgress;
            result = { success: true };
            return {
              player: {
                ...state.player,
                currentEnergy: updatedEnergy,
              },
              currentCourseFinalProject: {
                ...state.currentCourseFinalProject,
                currentProgress: isCompleted
                  ? state.currentCourseFinalProject.requiredProgress
                  : updatedProgress,
              },
            };
          }
        });
        return result;
      },
      claimCompletedCourseRewards: (): ActionResult => {
        let result: ActionResult = { success: false };
        set((state) => {
          if (!state.currentCourse || !state.currentCourseFinalProject) {
            result = { success: false, error: "noActiveCourse" };
            return {};
          } else if (
            state.currentCourseFinalProject.currentProgress <
            state.currentCourseFinalProject.requiredProgress
          ) {
            result = { success: false, error: "finalProjectNotCompleted" };
            return {};
          } else {
            result = { success: true };
            const updatedXpPlayer = addExpToPlayer(
              state.player,
              state.currentCourse.rewardExp,
            );
            const updatedSkillsPlayer = increasePlayerSkills(
              state.player,
              state.currentCourse.skillImpact,
            );
            return {
              player: {
                ...state.player,
                ...updatedXpPlayer,
                learningSkills: state.player.learningSkills + 1, // Each completed course increases learning skills by 1
                skills: {
                  ...updatedSkillsPlayer,
                },
                completedCoursesIds: [
                  ...state.player.completedCoursesIds,
                  state.currentCourse.id,
                ],
              },
              currentCourse: null,
              currentCourseFinalProject: null,
            };
          }
        });
        return result;
      },
      buyItem: (shopItem: ShopItem): ActionResult => {
        let result: ActionResult = { success: false };
        set((state) => {
          if (state.player.money < shopItem.cost) {
            result = { success: false, error: "notEnoughMoney" };
            return {};
          }

          if (
            shopItem.itemType === "passive" &&
            state.player.ownedPassiveItemsIds.includes(shopItem.id)
          ) {
            result = { success: false, error: "itemAlreadyOwned" };
            return {};
          }

          result = { success: true };

          if (shopItem.itemType === "passive") {
            const updatedPlayer = applyItemEffectsToPlayer(
              state.player,
              shopItem,
            );
            const nextPlayer: Player = {
              ...updatedPlayer,
              money: updatedPlayer.money - shopItem.cost,
              ownedPassiveItemsIds: [
                ...state.player.ownedPassiveItemsIds,
                shopItem.id,
              ],
            };
            return {
              player: nextPlayer,
              weeklyExpenses: calculateWeeklyExpenses(nextPlayer),
            };
          }

          const currentConsumableAmount =
            state.player.ownedConsumableItems[shopItem.id] ?? 0;

          return {
            player: {
              ...state.player,
              money: state.player.money - shopItem.cost,
              ownedConsumableItems: {
                ...state.player.ownedConsumableItems,
                [shopItem.id]: currentConsumableAmount + 1,
              },
            },
          };
        });
        return result;
      },
      consumeItem: (shopItem: ShopItem): ActionResult => {
        let result: ActionResult = { success: false };
        set((state) => {
          if (shopItem.itemType !== "consumable") {
            result = { success: false, error: "itemIsNotConsumable" };
            return {};
          }

          const currentConsumableAmount =
            state.player.ownedConsumableItems[shopItem.id] ?? 0;

          if (currentConsumableAmount <= 0) {
            result = { success: false, error: "itemNotOwned" };
            return {};
          }

          result = { success: true };
          const updatedPlayer = applyItemEffectsToPlayer(
            state.player,
            shopItem,
          );

          const updatedConsumableItems = {
            ...state.player.ownedConsumableItems,
          };
          if (currentConsumableAmount === 1) {
            updatedConsumableItems[shopItem.id] = 0;
            delete updatedConsumableItems[shopItem.id];
          } else {
            updatedConsumableItems[shopItem.id] = currentConsumableAmount - 1;
          }

          return {
            player: {
              ...updatedPlayer,
              ownedConsumableItems: updatedConsumableItems,
            },
          };
        });
        return result;
      },
      resetGame: (options?: InitialRunOptions) =>
        set((state) => ({
          ...resetCareerRunState(state, options),
          lastWeekRecap: null,
        })),
      recordCareerScorecard: (scorecard: CareerScorecard) =>
        set((state) => ({
          careerHistory: [scorecard, ...state.careerHistory],
        })),

      // Settings & Cross-run Meta
      setLanguage: (language: SupportedLanguage) => set({ language }),
      setTheme: (themeId: ThemeId) => set({ theme: themeId }),
      unlockTheme: (themeId: ThemeId) =>
        set((state) => {
          if (!state.unlockedThemes.includes(themeId)) {
            return { unlockedThemes: [...state.unlockedThemes, themeId] };
          }
          return state;
        }),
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
