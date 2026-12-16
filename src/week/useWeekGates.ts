import { useGameStore } from "../store/useGameStore";
import {
  getActiveBlockingModal,
  isAdvanceBlocked,
  type BlockingModal,
} from "./weekPresentation";
import { readWeekGateInput } from "./weekSequence";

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
