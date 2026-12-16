import { ALL_THEME_IDS, type ThemeId } from "../../gameEngine/interfaces/Theme";
import {
  createInitialMetaState,
  type CrossRunMetaState,
  type SupportedLanguage,
} from "../../gameEngine/initialRun";
import { isValidThemeId } from "../../gameEngine/themeUnlocks";
import type { GameSliceCreator } from "./shared";

/** Settings & cross-run meta actions: language, themes and the storage warning. */
export interface MetaSlice {
  setHasReadStorageWarning: (hasRead: boolean) => void;
  setLanguage: (language: SupportedLanguage) => void;
  setTheme: (themeId: ThemeId) => void;
  unlockAllThemes: () => void;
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

  unlockAllThemes: () => set({ unlockedThemes: [...ALL_THEME_IDS] }),
});
