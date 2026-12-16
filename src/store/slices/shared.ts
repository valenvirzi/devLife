import type { StateCreator } from "zustand";
import type { ThemeId } from "../../gameEngine/interfaces/Theme";
import type { PersistedGameState } from "../../gameEngine/initialRun";
import { extractPersistedState } from "../../gameEngine/persistence";
import { evaluateThemeUnlocks } from "../../gameEngine/themeUnlocks";
import { THEMES } from "../../data/themes";
import i18n from "../../i18n/config";
import { toast } from "../useToastStore";
import type { GameState } from "../gameState";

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
    toast.success(
      i18n.t("themes.unlockedToast", {
        theme: themeName,
        defaultValue: `Theme unlocked: ${themeName}! Check Settings to try it out.`,
      }),
    );
  }
}

export function notifySkillGains(
  skillsGained: Record<string, number>,
): void {
  for (const [skill, amount] of Object.entries(skillsGained)) {
    if (amount <= 0) continue;
    const skillName =
      skill === "programmingSkills"
        ? i18n.t("common:stats.programmingSkills")
        : skill === "softSkills"
          ? i18n.t("common:stats.softSkills")
          : skill === "learningSkills"
            ? i18n.t("common:stats.learningSkills")
            : i18n.t(`common:skills.${skill}`, { defaultValue: skill });
    toast.success(
      i18n.t("common:skillGain", {
        amount,
        skill: skillName,
        defaultValue: `+${amount} ${skillName}`,
      }),
    );
  }
}
