import { useShallow } from "zustand/react/shallow";
import { useGameStore } from "../store/useGameStore";
import {
  getActiveBlockingModal,
  isAdvanceBlocked,
  type BlockingModal,
} from "./weekPresentation";
import { readWeekGateInput } from "./weekSequence";
import {
  getFabState,
  isWorkOpen,
  type FabState,
} from "./fabState";

/** The single blocking modal that may show right now (null for none). */
export function useActiveBlockingModal(): BlockingModal | null {
  return useGameStore((state) =>
    getActiveBlockingModal(readWeekGateInput(state)),
  );
}

/** Whether the FAB (and Shift+Enter) must refuse to advance the week. */
export function useAdvanceBlocked(): boolean {
  return useGameStore((state) => isAdvanceBlocked(readWeekGateInput(state)));
}

/** The FAB's visual state (GDD 06 · Header & navigation). */
export function useFabState(): FabState {
  const gate = useGameStore(useShallow((state) => readWeekGateInput(state)));
  const advancing = useGameStore(
    (state) => state.weekPresentation.stage === "animating",
  );
  const currentEnergy = useGameStore((state) => state.player.currentEnergy);
  const energyMax = useGameStore((state) => state.player.energyMax);
  const hasIncompleteWork = useGameStore(
    (state) =>
      (state.currentJob !== null && isWorkOpen(state.currentJobTask)) ||
      (state.currentCourse !== null &&
        isWorkOpen(state.currentCourseFinalProject)),
  );
  return getFabState({
    gate,
    advancing,
    currentEnergy,
    energyMax,
    hasIncompleteWork,
  });
}
