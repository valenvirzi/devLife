import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  GAME_STORAGE_KEY,
  PERSISTENCE_VERSION,
  createVersionedPersistStorage,
  extractPersistedState,
  mergePersistedState,
  migratePersistedState,
} from "../gameEngine/persistence";
import type { PersistedGameState } from "../gameEngine/initialRun";
import { createCareerSlice } from "./slices/careerSlice";
import { createLearningSlice } from "./slices/learningSlice";
import { createMetaSlice } from "./slices/metaSlice";
import { createMinigameSlice } from "./slices/minigameSlice";
import { createRunSlice } from "./slices/runSlice";
import { createShopSlice } from "./slices/shopSlice";
import { createUiSlice } from "./slices/uiSlice";
import type { GameState } from "./gameState";

export type { GameState } from "./gameState";
export type {
  ActionResult,
  ApplyJobActionResult,
  BuyItemActionResult,
  ClaimTaskActionResult,
  ConsumeItemActionResult,
  ConversionActionResult,
  DecompressActionResult,
  OpenPerkDraftActionResult,
  RequestPromotionActionResult,
  ResolveRandomEventActionResult,
  SelectPerkActionResult,
  SellItemActionResult,
  WorkProjectActionResult,
  WorkTaskActionResult,
} from "./actionResults";

export const useGameStore = create<GameState>()(
  persist(
    (...args) => ({
      ...createRunSlice(...args),
      ...createCareerSlice(...args),
      ...createLearningSlice(...args),
      ...createShopSlice(...args),
      ...createMetaSlice(...args),
      ...createMinigameSlice(...args),
      ...createUiSlice(...args),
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
