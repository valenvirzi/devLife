import { ALL_THEME_IDS, type ThemeId } from "../../gameEngine/interfaces/Theme";
import type { WordRainInputMode } from "../../gameEngine/interfaces/Persistence";
import {
  createInitialMetaState,
  type CrossRunMetaState,
  type PersistedGameState,
  type SupportedLanguage,
} from "../../gameEngine/initialRun";
import { extractPersistedState } from "../../gameEngine/persistence";
import { IDLE_WEEK_PRESENTATION } from "../../week/weekPresentation";
import { isValidThemeId } from "../../gameEngine/achievements";
import type { GameSliceCreator } from "./shared";
import { emitFeedback } from "../../feedback/feedbackBus";
import {
  completeOnboardingStep,
  dismissOnboardingHint,
  getAutoCompletedSteps,
  replayOnboarding,
  skipOnboarding,
  type OnboardingHintId,
  type OnboardingStepId,
} from "../../gameEngine/onboarding";

/** Settings & cross-run meta actions: language, themes and the storage warning. */
export interface MetaSlice {
  setHasReadStorageWarning: (hasRead: boolean) => void;
  setLanguage: (language: SupportedLanguage) => void;
  setTheme: (themeId: ThemeId) => void;
  unlockAllThemes: () => void;
  setSfxVolume: (value: number) => void;
  setMusicVolume: (value: number) => void;
  setMasterMuted: (muted: boolean) => void;
  setHaptics: (enabled: boolean) => void;
  setReduceMotion: (enabled: boolean) => void;
  setMinigamesEnabled: (enabled: boolean) => void;
  setMinigameExtendedTime: (enabled: boolean) => void;
  setMinigameTapAssist: (enabled: boolean) => void;
  setWordRainInputMode: (mode: WordRainInputMode) => void;
  /** Records the steps the state already shows as done (idempotent). */
  syncOnboarding: () => void;
  completeOnboardingStep: (id: OnboardingStepId) => void;
  dismissOnboardingHint: (id: OnboardingHintId) => void;
  skipOnboarding: () => void;
  replayOnboarding: () => void;
  importSave: (imported: PersistedGameState) => void;
}

function sanitizeVolume(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 70;
}

export const createMetaSlice: GameSliceCreator<
  MetaSlice & CrossRunMetaState
> = (set) => ({
  ...createInitialMetaState(),

  setHasReadStorageWarning: (hasRead) =>
    set({ hasReadStorageWarning: hasRead }),

  setLanguage: (language: SupportedLanguage) => set({ language }),

  setTheme: (themeId: ThemeId) =>
    set((state) => {
      if (!isValidThemeId(themeId) || !state.unlockedThemes.includes(themeId)) {
        return {};
      }
      return { theme: themeId };
    }),

  unlockAllThemes: () =>
    set(() => {
      emitFeedback([{ type: "themesAllUnlocked" }]);
      return { unlockedThemes: [...ALL_THEME_IDS] };
    }),
  setSfxVolume: (value) =>
    set((state) => ({
      settings: { ...state.settings, sfxVolume: sanitizeVolume(value) },
    })),
  setMusicVolume: (value) =>
    set((state) => ({
      settings: { ...state.settings, musicVolume: sanitizeVolume(value) },
    })),
  setMasterMuted: (muted) =>
    set((state) => ({
      settings: { ...state.settings, masterMuted: muted },
    })),
  setHaptics: (enabled) =>
    set((state) => ({
      settings: { ...state.settings, haptics: enabled },
    })),
  setReduceMotion: (enabled) =>
    set((state) => ({
      settings: { ...state.settings, reduceMotion: enabled },
    })),
  setMinigamesEnabled: (enabled) =>
    set((state) => ({
      settings: { ...state.settings, minigamesEnabled: enabled },
    })),
  setMinigameExtendedTime: (enabled) =>
    set((state) => ({
      settings: { ...state.settings, minigameExtendedTime: enabled },
    })),
  setMinigameTapAssist: (enabled) =>
    set((state) => ({
      settings: { ...state.settings, minigameTapAssist: enabled },
    })),
  setWordRainInputMode: (mode) =>
    set((state) => ({
      settings: { ...state.settings, wordRainInputMode: mode },
    })),

  syncOnboarding: () =>
    set((state) => {
      const done = getAutoCompletedSteps(state, state.onboarding);
      if (done.length === 0) return state;
      return {
        onboarding: done.reduce(completeOnboardingStep, state.onboarding),
      };
    }),
  completeOnboardingStep: (id) =>
    set((state) => ({
      onboarding: completeOnboardingStep(state.onboarding, id),
    })),
  dismissOnboardingHint: (id) =>
    set((state) => ({
      onboarding: dismissOnboardingHint(state.onboarding, id),
    })),
  skipOnboarding: () =>
    set((state) => ({ onboarding: skipOnboarding(state.onboarding) })),
  replayOnboarding: () => set({ onboarding: replayOnboarding() }),
  importSave: (imported) =>
    set(() => ({
      ...extractPersistedState(imported),
      lastWeekRecap: null,
      weekPresentation: IDLE_WEEK_PRESENTATION,
      isPerkDraftModalOpen: false,
    })),
});
