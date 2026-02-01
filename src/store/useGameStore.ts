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
  updateJobSearchResults: (player: Player) => void;
  toggleBookmarkJob: (jobId: string) => void;
  updateCurrentJob: (job: Job | null) => void;
  generateNewJobTask: () => void;
  addProgressToCurrentJobTask: (bonusProgress?: number) => void;
  claimJobTaskRewards: () => void;
  updateCurrentCourse: (course: Course | null) => void;
  generateNewCourseFinalProject: () => void;
  resetGame: () => void;

  // Settings
  setLanguage: (language: "en" | "es") => void;
  setSoundVolume: (volume: number) => void;
  setMusicVolume: (volume: number) => void;
  setTheme: (themeId: ThemeId) => void;
  unlockTheme: (themeId: ThemeId) => void;
}

//TODO: Add a feature to save some job offers as bookmarked but with the chance of them expiring after each week.

export const useGameStore = create<GameState>()(
  persist(
    (set) => ({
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
        currentJobId: undefined,
        currentCourseId: undefined,
        currentJobTenure: undefined,
        completedCoursesIds: [],
        ownedItemsIds: [],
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
            },
            currentWeek: state.currentWeek + 1,
            currentJobSearchTries: 0,
            availableJobs: expireJobOffers(state.player, state.availableJobs),
          };
        });
      },

      applyToJob: (job) => set({ currentJob: job }),
      updateJobSearchResults: (player: Player) => {
        set((state) => {
          if (state.currentJobSearchTries >= player.maxJobSearchTries) {
            // No more job search tries left
            return {};
          } else if (
            state.availableJobs.length >= getMaxAvailableJobsAmountPossible()
          ) {
            // There are no more available jobs to offer
            return {};
          } else {
            // TODO: Make sure that the new jobs offered are unique and not already in the availableJobs list
            const newJobs: Job[] = lookForJobs(player, state.availableJobs);
            return {
              availableJobs: [...state.availableJobs, ...newJobs],
              currentJobSearchTries: state.currentJobSearchTries + 1,
            };
          }
        });
      },
      toggleBookmarkJob: (jobId: string) => {
        set((state) => {
          if (
            state.availableJobs.filter((job) => job.isBookmarked).length >=
              state.player.bookmarkedJobsLimit &&
            !state.availableJobs.find((job) => job.id === jobId)?.isBookmarked
          ) {
            throw new Error("Bookmarked jobs limit reached.");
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
            return {
              availableJobs: updatedJobs,
            };
          }
        });
      },
      updateCurrentJob: (job) => set({ currentJob: job }),
      generateNewJobTask: () =>
        set((state) => {
          if (!state.currentJob) {
            return { currentJobTask: null };
          } else {
            const newTask: Task = generateTask(state.player, state.currentJob);
            return { currentJobTask: newTask };
          }
        }),
      addProgressToCurrentJobTask: (bonusProgress = 0) => {
        // TODO: Make bonusProgress come from minigame's result, and possibly from items or perks.
        set((state) => {
          if (!state.currentJobTask) {
            throw new Error("No current job task to work on.");
          } else if (
            state.currentJobTask.currentProgress >=
            state.currentJobTask.requiredProgress
          ) {
            throw new Error("Task is already completed.");
          } else if (
            calculateUpdatedMainStat(
              state.player.currentEnergy,
              state.currentJobTask.costPerProgress,
            ) < 0
          ) {
            throw new Error("Not enough energy to work on the task.");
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
      },
      claimJobTaskRewards: () => {
        set((state) => {
          if (!state.currentJobTask) {
            throw new Error("No current job task to claim rewards from.");
          } else if (
            state.currentJobTask.currentProgress <
            state.currentJobTask.requiredProgress
          ) {
            throw new Error("Task is not yet completed.");
          } else {
            const updatedXpPlayer = addExpToPlayer(
              state.player,
              state.currentJobTask.rewardExp,
            );

            return {
              player: {
                ...state.player,
                ...updatedXpPlayer,
              },
            };
          }
        });
      },
      // TODO: Add confirmation before replacing current course if there is one
      updateCurrentCourse: (course) => set({ currentCourse: course }),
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
      resetGame: () =>
        set(() => ({
          isFirstTime: true,
          hasReadStorageWarning: false,
          player: {
            name: "player",
            age: 936, // In weeks, game's time unit
            money: 1000,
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
            languages: {},
            frameworks: {},
            specializations: {},
            currentJobId: undefined,
            currentCourseId: undefined,
            currentJobTenure: undefined,
            completedCoursesIds: [],
            ownedItemsIds: [],
            acquaintancesIds: [],
            friendsIds: [],
            boughtCoursesIds: [],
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
      setSoundVolume: (soundVolume) => set({ soundVolume }),
      setMusicVolume: (musicVolume) => set({ musicVolume }),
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
