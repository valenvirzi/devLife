import type { WeekRecap } from "../../gameEngine/advanceWeek";
import type { GameSliceCreator } from "./shared";

/** Ephemeral run UI state: never persisted, reset on new runs. */
export interface UiSlice {
  lastWeekRecap: WeekRecap | null;
  isPerkDraftModalOpen: boolean;
  dismissWeekRecap: () => void;
  closePerkDraftModal: () => void;
}

export const createUiSlice: GameSliceCreator<UiSlice> = (set) => ({
  lastWeekRecap: null,
  isPerkDraftModalOpen: false,

  dismissWeekRecap: () => set({ lastWeekRecap: null }),
  closePerkDraftModal: () => set({ isPerkDraftModalOpen: false }),
});
