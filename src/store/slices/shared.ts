import type { StateCreator } from "zustand";
import type { PersistedGameState } from "../../gameEngine/initialRun";
import { extractPersistedState } from "../../gameEngine/persistence";
import { evaluateAchievements } from "../../gameEngine/achievements";
import type { GameState } from "../gameState";
import { emitFeedback } from "../../feedback/feedbackBus";

/**
 * A slice creator bound to the composed store, so each slice gets `set`/`get`
 * typed against the full `GameState` it is spread into.
 */
export type GameSliceCreator<Slice> = StateCreator<GameState, [], [], Slice>;

export interface PersistedPatch {
  patch: PersistedGameState;
  /** Achievement ids unlocked by this transition (rewards are already in `patch`). */
  newlyUnlocked: string[];
}

/**
 * Persisted view of a transition result. Ephemeral UI state (`lastWeekRecap`,
 * `isPerkDraftModalOpen`) is deliberately excluded, so patching never clobbers it.
 */
export function toPersistedPatch(
  state: PersistedGameState,
): PersistedGameState {
  return extractPersistedState(state);
}

/**
 * Evaluates achievements on a transition result and returns the persisted patch
 * plus the achievement ids unlocked by it. Actions then do `set(patch)` and
 * `notifyAchievementUnlocks(newlyUnlocked)`, so the unlock wiring lives in one place.
 */
export function toAchievementPatch<T extends PersistedGameState>(
  state: T,
): PersistedPatch {
  const { state: evaluated, newlyUnlocked } = evaluateAchievements(state);
  return {
    patch: toPersistedPatch(evaluated),
    newlyUnlocked,
  };
}

/** Fires one `achievementUnlocked` feedback event per unlock (the reveal shows its reward). */
export function notifyAchievementUnlocks(
  newlyUnlocked: readonly string[],
): void {
  if (newlyUnlocked.length === 0) return;
  emitFeedback(
    newlyUnlocked.map((achievementId) => ({
      type: "achievementUnlocked" as const,
      achievementId,
    })),
  );
}

export function notifySkillGains(
  skillsGained: Record<string, number>,
): void {
  const events = Object.entries(skillsGained)
    .filter(([, amount]) => amount > 0)
    .map(([skill, amount]) => ({
      type: "skillGained" as const,
      skill,
      amount,
    }));
  if (events.length > 0) {
    emitFeedback(events);
  }
}

/**
 * Floats the Energy spent and the progress gained by one Work Session or Crunch
 * (GDD 05 micro-feedback): Energy over the header bar, progress over the work card.
 */
export function notifyWorkSession(input: {
  energySpent: number;
  progressAdded: number;
  anchor: string;
}): void {
  emitFeedback([
    { type: "statDelta", stat: "energy", amount: -input.energySpent },
    { type: "progressGained", amount: input.progressAdded, anchor: input.anchor },
  ]);
}
