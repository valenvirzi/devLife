import type { StateCreator } from "zustand";
import type { ThemeId } from "../../gameEngine/interfaces/Theme";
import type { PersistedGameState } from "../../gameEngine/initialRun";
import { extractPersistedState } from "../../gameEngine/persistence";
import { evaluateThemeUnlocks } from "../../gameEngine/themeUnlocks";
import { THEMES } from "../../data/themes";
import i18n from "../../i18n/config";
import type { GameState } from "../gameState";
import { emitFeedback } from "../../feedback/feedbackBus";

/**
 * A slice creator bound to the composed store, so each slice gets `set`/`get`
 * typed against the full `GameState` it is spread into.
 */
export type GameSliceCreator<Slice> = StateCreator<GameState, [], [], Slice>;

export interface PersistedPatch {
  patch: PersistedGameState;
  newlyUnlocked: ThemeId[];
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
 * Evaluates theme unlocks on a transition result and returns the persisted patch
 * plus the theme ids unlocked by it. Actions then do `set(patch)` and
 * `notifyThemeUnlocks(newlyUnlocked)`, so the theme-unlock wiring lives in one place.
 */
export function toThemeUnlockPatch<T extends PersistedGameState>(
  state: T,
): PersistedPatch {
  const { state: unlockedState, newlyUnlocked } = evaluateThemeUnlocks(state);
  return {
    patch: toPersistedPatch(unlockedState),
    newlyUnlocked,
  };
}

export function notifyThemeUnlocks(newlyUnlocked: readonly ThemeId[]): void {
  for (const themeId of newlyUnlocked) {
    const themeDef = THEMES[themeId];
    if (!themeDef) continue;
    const themeName = i18n.t(themeDef.nameKey, {
      defaultValue: themeDef.name,
    });
    emitFeedback([
      {
        type: "themeUnlocked",
        themeId,
        themeName,
      },
    ]);
  }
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
