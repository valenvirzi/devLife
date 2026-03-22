import { create } from "zustand";
import type { Player } from "../gameEngine/interfaces/Player";
import type { Job } from "../gameEngine/interfaces/Job";
import type { Task } from "../gameEngine/interfaces/Task";
import type { Course } from "../gameEngine/interfaces/Course";
import { lookForJobs } from "../gameEngine/jobsGeneration";
import { generateTask } from "../gameEngine/taskGeneration";
import {
  calculateUpdatedMainStat,
  updatedPlayerMainStat,
} from "../gameEngine/playerStatsFunctions";
import { addExpToPlayer } from "../gameEngine/playerExpFunctions";
import { persist } from "zustand/middleware";
import type { ThemeId } from "../gameEngine/interfaces/Theme";
import i18n from "../i18n/config";
import { getMaxAvailableJobsAmountPossible } from "../gameEngine/getMaxAvailableJobsAmountPossible";
import { expireJobOffers } from "../gameEngine/expireJobOffers";
import type { FinalProject } from "../gameEngine/interfaces/FinalProject";
import { generateFinalProject } from "../gameEngine/finalProjectGeneration";
import { increasePlayerSkills } from "../gameEngine/playerSkillsFunctions";
import type { ShopItem } from "../gameEngine/interfaces/Item";
import { applyItemEffectsToPlayer } from "../gameEngine/ItemEffectsFunctions";

export type ActionResult = { success: boolean; error?: string };

interface GameState {
  // GAME STATE
  isFirstTime: boolean;
  hasReadStorageWarning: boolean;
  player: Player;
  currentWeek: number;
  currentJobSearchTries: number;
  currentJob: Job | null;
  currentJobTask: Task | null;
  availableJobs: Job[];
  currentCourse: Course | null;
  currentCourseFinalProject: FinalProject | null;
  weeklyExpenses: number;
  achievementsUnlockedIds: string[];

  // UI/SETTINGS
  language: string;
  soundVolume: number;
  musicVolume: number;
  theme: ThemeId;
  unlockedThemes: ThemeId[];

  // Game Logic
  setIsFirstTime: (isFirstTime: boolean) => void;
  setHasReadStorageWarning: (hasRead: boolean) => void;
  changePlayerName: (name: string) => void;
  setPlayer: (player: Player) => void;
  advanceWeek: () => void;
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

  resetGame: () => void;

  // Settings
  setLanguage: (language: "en" | "es") => void;
  setSoundVolume: (volume: number) => void;
  setMusicVolume: (volume: number) => void;
  setTheme: (themeId: ThemeId) => void;
  unlockTheme: (themeId: ThemeId) => void;
}

// TODO: Catch errors and show user-friendly messages in the UI.

//TODO: Add a feature to save some job offers as bookmarked but with the chance of them expiring after each week.

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      // GAME STATE
      isFirstTime: true,
      hasReadStorageWarning: false,
      player: {
        name: "player",
        age: 936, // In weeks, game's time unit
        money: 1000,
        level: 1,
        currentXp: 40,
        pendingUpgrades: 0,
        currentFocus: 80,
        focusMax: 140,
        currentEnergy: 80,
        energyMax: 140,
        focusRecovery: 15,
        energyRecovery: 15,
        learningSkills: 30,
        programmingSkills: 70,
        softSkills: 50,
        goodFitChance: 0.3,
        maxJobSearchResults: 3,
        maxJobSearchTries: 2,
        jobExpirationReductionFactor: 0,
        bookmarkedJobsLimit: 3,

        experience: 40,
        skills: {
          languages: {
            html: 80,
            css: 80,
            javaScript: 90,
            typeScript: 90,
          },
          frameworks: {
            react: 80,
            tailwind: 80,
            nextJS: 70,
          },
          specializations: {
            frontEnd: 90,
            backEnd: 80,
            devOps: 80,
            teamLead: 95,
          },
        },

        currentJobTenure: undefined,
        completedCoursesIds: [],
        ownedPassiveItemsIds: [],
        ownedConsumableItems: {},
        acquaintancesIds: [],
        friendsIds: [],
        boughtCoursesIds: [],
      },
      currentWeek: 0,
      currentJobSearchTries: 0,
      currentJob: null,
      currentJobTask: null,
      availableJobs: [],
      currentCourse: null,
      currentCourseFinalProject: null,
      currentCourseProgress: 0,
      weeklyExpenses: 0,
      achievementsUnlockedIds: [],

      // UI/SETTINGS
      language: "en",
      soundVolume: 70,
      musicVolume: 50,
      theme: "dark",
      unlockedThemes: ["dark", "light"],

      // Game Logic
      setIsFirstTime: (isFirstTime) => set({ isFirstTime }),
      setHasReadStorageWarning: (hasRead) =>
        set({ hasReadStorageWarning: hasRead }),
      changePlayerName: (name) =>
        set((state) => ({ player: { ...state.player, name } })),
      setPlayer: (player) => set({ player }),

      advanceWeek: () => {
        // TODO: Finish this function
        // TODO: Expire random jobs (later make item that makes that less likely)

        set((state) => {
          return {
            player: {
              ...state.player,
              age: state.player.age + 1,
              currentEnergy: updatedPlayerMainStat(
                state.player.currentEnergy,
                state.player.energyMax,
                0,
                state.player.energyRecovery,
              ),
              currentFocus: updatedPlayerMainStat(
                state.player.currentFocus,
                state.player.focusMax,
                state.currentJob?.statImpact.focus || 0,
                state.player.focusRecovery,
              ),
              experience: state.player.experience + (state.currentJob ? 1 : 0),
              money:
                state.player.money -
                state.weeklyExpenses +
                (state.currentJob?.salary || 0),
              currentJobTenure: state.currentJob
                ? (state.player.currentJobTenure || 0) + 1
                : undefined,
            },
            currentWeek: state.currentWeek + 1,
            currentJobSearchTries: 0,
            availableJobs: expireJobOffers(state.player, state.availableJobs),
          };
        });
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
        const state = get();
        if (state.currentJob) {
          if (
            !confirm(
              "Are you sure you want to leave your current job? Your job tenure progress will be lost.",
            )
          ) {
            return { success: false, error: "startJobCancelled" };
          }
        }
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
        if (
          !confirm(
            "Are you sure you want to quit your current job? Your job tenure progress will be lost.",
          )
        ) {
          return { success: false, error: "quitJobCancelled" };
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
        if (state.currentCourse) {
          if (
            !confirm(
              "Are you sure you want to replace your current course? Current progress will be lost.",
            )
          ) {
            return { success: false, error: "enrollmentCancelled" };
          }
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
        if (
          !confirm(
            "Are you sure you want to drop your current course? All progress will be lost.",
          )
        ) {
          return { success: false, error: "dropCancelled" };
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
            return {
              player: {
                ...updatedPlayer,
                money: updatedPlayer.money - shopItem.cost,
                ownedPassiveItemsIds: [
                  ...state.player.ownedPassiveItemsIds,
                  shopItem.id,
                ],
              },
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
      resetGame: () =>
        set(() => ({
          isFirstTime: true,
          hasReadStorageWarning: false,
          player: {
            name: "Player",
            age: 936, // In weeks, game's time unit
            money: 100,
            level: 1,
            currentXp: 0,
            pendingUpgrades: 0,
            currentFocus: 100,
            focusMax: 100,
            currentEnergy: 100,
            energyMax: 100,
            focusRecovery: 15,
            energyRecovery: 15,
            learningSkills: 30,
            programmingSkills: 70,
            softSkills: 50,
            goodFitChance: 0.3,
            maxJobSearchResults: 3,
            maxJobSearchTries: 2,
            jobExpirationReductionFactor: 0,
            bookmarkedJobsLimit: 3,
            experience: 0,
            skills: {
              languages: {
                html: 10,
                css: 10,
                javaScript: 10,
                typeScript: 10,
              },
              frameworks: {
                react: 10,
                tailwind: 10,
                nextJS: 10,
              },
              specializations: {
                frontEnd: 10,
                backEnd: 10,
                devOps: 10,
                teamLead: 10,
              },
            },
            currentJobTenure: undefined,
            boughtCoursesIds: [],
            completedCoursesIds: [],
            ownedPassiveItemsIds: [],
            ownedConsumableItems: {},
            acquaintancesIds: [],
            friendsIds: [],
          },
          currentWeek: 0,
          currentJob: null,
          currentJobTask: null,
          currentJobSearchTries: 0,
          availableJobs: [],
          currentCourse: null,
          currentCourseFinalProject: null,
          weeklyExpenses: 0,
        })),

      // Settings
      setLanguage: (language) => {
        set({ language });
        i18n.changeLanguage(language);
      },
      setSoundVolume: (soundVolume: number) => set({ soundVolume }),
      setMusicVolume: (musicVolume: number) => set({ musicVolume }),
      setTheme: (themeId: ThemeId) => set({ theme: themeId }),
      unlockTheme: (themeId: ThemeId) =>
        set((state) => {
          if (!state.unlockedThemes.includes(themeId)) {
            return { unlockedThemes: [...state.unlockedThemes, themeId] };
          }
          return state;
        }),
    }),
    { name: "dev-life-game-state" },
  ),
);
