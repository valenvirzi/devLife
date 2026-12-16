import {
  resolveFocusedSession,
  type FocusedSessionError,
  type FocusedSessionInput,
  type FocusedSessionSummary,
} from "../../gameEngine/minigames/focusedSession";
import { emitFeedback } from "../../feedback/feedbackBus";
import { FEEDBACK_ANCHORS } from "../../feedback/feedbackAnchors";
import {
  notifyAchievementUnlocks,
  notifyWorkSession,
  toAchievementPatch,
  type GameSliceCreator,
} from "./shared";

export type FocusedSessionActionResult =
  | { success: true; summary: FocusedSessionSummary }
  | { success: false; error: FocusedSessionError };

/** Focused Session actions (ADR-0005). Results reach the run only via `bonusProgress`. */
export interface MinigameSlice {
  /** Ephemeral: the previous draw, so the pool never repeats it. Not persisted. */
  lastMinigameId: string | null;
  completeFocusedSession: (
    input: FocusedSessionInput,
  ) => FocusedSessionActionResult;
}

export const createMinigameSlice: GameSliceCreator<MinigameSlice> = (
  set,
  get,
) => ({
  lastMinigameId: null,

  completeFocusedSession: (input): FocusedSessionActionResult => {
    const before = get();
    const result = resolveFocusedSession(before, input);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const { summary } = result;
    const { patch, newlyUnlocked } = toAchievementPatch(result.state);
    set({ ...patch, lastMinigameId: input.minigameId });
    notifyAchievementUnlocks(newlyUnlocked);

    const anchor =
      input.context === "jobTask"
        ? FEEDBACK_ANCHORS.currentJobTask
        : FEEDBACK_ANCHORS.courseFinalProject;
    notifyWorkSession({
      energySpent: summary.energySpent,
      progressAdded: summary.progressAdded,
      anchor,
    });
    if (summary.focusSpent > 0) {
      emitFeedback([
        { type: "statDelta", stat: "focus", amount: -summary.focusSpent },
      ]);
    }
    emitFeedback([
      {
        type: "minigameResult",
        grade: summary.grade,
        progressAdded: summary.progressAdded,
      },
    ]);
    if (summary.xpBurst > 0) {
      emitFeedback([{ type: "xpGain", amount: summary.xpBurst }]);
      if (result.state.player.level > before.player.level) {
        emitFeedback([{ type: "levelUp", level: result.state.player.level }]);
      }
    }
    if (summary.isCompleted) {
      emitFeedback([{ type: "taskComplete" }]);
    }
    return { success: true, summary };
  },
});
