import type { WeekRecap } from "../../gameEngine/advanceWeek";
import {
  IDLE_WEEK_PRESENTATION,
  type WeekPresentation,
} from "../../week/weekPresentation";
import type { GameSliceCreator } from "./shared";

/** Ephemeral run UI state: never persisted, reset on new runs. */
export interface UiSlice {
  lastWeekRecap: WeekRecap | null;
  /** Where the Advance Week presentation is (GDD 05 · Week transition). */
  weekPresentation: WeekPresentation;
  isPerkDraftModalOpen: boolean;
  setWeekPresentation: (patch: Partial<WeekPresentation>) => void;
  dismissWeekRecap: () => void;
  closePerkDraftModal: () => void;
}

export const createUiSlice: GameSliceCreator<UiSlice> = (set) => ({
  lastWeekRecap: null,
  weekPresentation: IDLE_WEEK_PRESENTATION,
  isPerkDraftModalOpen: false,

  setWeekPresentation: (patch) =>
    set((state) => ({ weekPresentation: { ...state.weekPresentation, ...patch } })),
  dismissWeekRecap: () =>
    set({ lastWeekRecap: null, weekPresentation: IDLE_WEEK_PRESENTATION }),
  closePerkDraftModal: () => set({ isPerkDraftModalOpen: false }),
});
