import type { CareerGoalId } from "../../gameEngine/interfaces/CareerGoal";
import type { RandomEventChoiceId } from "../../gameEngine/interfaces/RandomEvent";
import {
  advanceWeek as advanceWeekTransition,
  type WeekRecap,
} from "../../gameEngine/advanceWeek";
import { decompress as decompressTransition } from "../../gameEngine/decompress";
import {
  openPerkDraft as openPerkDraftTransition,
  rerollPerkDraft as rerollPerkDraftTransition,
  selectPerk as selectPerkTransition,
} from "../../gameEngine/perks";
import { resolveRandomEventChoice } from "../../gameEngine/randomEvents";
import {
  checkImmediateCareerGoalVictory,
  continueEndlessMode as continueEndlessModeTransition,
  enterCareerSetup as enterCareerSetupTransition,
  startNewCareer as startNewCareerTransition,
} from "../../gameEngine/careerLifecycle";
import {
  createInitialRunState,
  resetCareerRunState,
  type CareerRunState,
  type InitialRunOptions,
} from "../../gameEngine/initialRun";
import type {
  ActionResult,
  DecompressActionResult,
  OpenPerkDraftActionResult,
  RerollPerkDraftActionResult,
  ResolveRandomEventActionResult,
  SelectPerkActionResult,
} from "../actionResults";
import {
  notifyAchievementUnlocks,
  notifySkillGains,
  toAchievementPatch,
  type GameSliceCreator,
} from "./shared";
import { emitFeedback } from "../../feedback/feedbackBus";
import { IDLE_WEEK_PRESENTATION } from "../../week/weekPresentation";

/** Run & week actions: the weekly loop, career lifecycle and perk drafts. */
export interface RunSlice {
  changePlayerName: (name: string) => void;
  advanceWeek: () => WeekRecap;
  openPerkDraftModal: () => OpenPerkDraftActionResult;
  rerollPerkDraft: () => RerollPerkDraftActionResult;
  selectPerk: (perkId: string) => SelectPerkActionResult;
  resolveRandomEvent: (
    choiceId: RandomEventChoiceId,
  ) => ResolveRandomEventActionResult;
  decompress: () => DecompressActionResult;
  resetGame: (options?: InitialRunOptions) => void;
  startNewCareer: (options: {
    playerName: string;
    careerGoalId: CareerGoalId;
    backgroundId?: string;
    activeModifiers?: string[];
  }) => void;
  enterCareerSetup: () => void;
  continueEndlessMode: () => ActionResult;
}

export const createRunSlice: GameSliceCreator<RunSlice & CareerRunState> = (
  set,
  get,
) => ({
  ...createInitialRunState(),

  changePlayerName: (name) =>
    set((state) => {
      emitFeedback([{ type: "playerNameUpdated" }]);
      return { player: { ...state.player, name } };
    }),

  advanceWeek: () => {
    const { state: nextState, recap } = advanceWeekTransition(get());
    if (recap.blockedByPendingEvent || recap.blockedByRunEnd) {
      return recap;
    }
    const { patch, newlyUnlocked } = toAchievementPatch(nextState);
    const runEnded = patch.activeScorecard !== null;
    set({
      ...patch,
      lastWeekRecap: runEnded ? null : recap,
      isPerkDraftModalOpen: runEnded ? false : get().isPerkDraftModalOpen,
    });
    notifyAchievementUnlocks(newlyUnlocked);
    emitFeedback([{ type: "weekAdvanced", week: recap.week }]);
    notifySkillGains(recap.skillsGained);
    return recap;
  },

  openPerkDraftModal: (): OpenPerkDraftActionResult => {
    const result = openPerkDraftTransition(get());
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({
      pendingPerkDraft: result.state.pendingPerkDraft,
      perkDraftRerolled: result.state.perkDraftRerolled,
      isPerkDraftModalOpen: true,
    });
    emitFeedback([{ type: "perkDraftDealt" }]);
    return { success: true, draft: result.draft };
  },

  rerollPerkDraft: (): RerollPerkDraftActionResult => {
    const result = rerollPerkDraftTransition(get());
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({
      player: result.state.player,
      pendingPerkDraft: result.state.pendingPerkDraft,
      perkDraftRerolled: result.state.perkDraftRerolled,
    });
    emitFeedback([{ type: "perkDraftDealt" }]);
    return {
      success: true,
      draft: result.draft,
      focusSpent: result.focusSpent,
    };
  },

  selectPerk: (perkId: string): SelectPerkActionResult => {
    const result = selectPerkTransition(get(), perkId);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const { patch, newlyUnlocked } = toAchievementPatch(result.state);
    set({ ...patch, isPerkDraftModalOpen: false });
    notifyAchievementUnlocks(newlyUnlocked);
    emitFeedback([{ type: "perkChosen", perkName: result.perk.nameKey }]);
    return {
      success: true,
      perk: result.perk,
      stackCount: result.stackCount,
    };
  },

  resolveRandomEvent: (
    choiceId: RandomEventChoiceId,
  ): ResolveRandomEventActionResult => {
    const result = resolveRandomEventChoice(get(), choiceId);
    if (!result.ok) {
      return { success: false, error: result.error };
    }
    const checked = checkImmediateCareerGoalVictory(result.state);
    const { patch, newlyUnlocked } = toAchievementPatch(checked.state);
    set(patch);
    notifyAchievementUnlocks(newlyUnlocked);
    if (result.summary.expGained > 0) {
      emitFeedback([{ type: "xpGain", amount: result.summary.expGained }]);
    }
    if (result.summary.levelsGained > 0) {
      emitFeedback([{ type: "levelUp", level: checked.state.player.level }]);
    }
    return {
      success: true,
      summary: result.summary,
    };
  },

  decompress: (): DecompressActionResult => {
    const result = decompressTransition(get());
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({ player: result.state.player });
    emitFeedback([
      { type: "decompress", energySpent: result.energySpent, focusGained: result.focusGained },
    ]);
    return {
      success: true,
      energySpent: result.energySpent,
      focusGained: result.focusGained,
    };
  },

  resetGame: (options?: InitialRunOptions) =>
    set((state) => {
      emitFeedback([{ type: "resetGame" }]);
      return {
        ...resetCareerRunState(state, options),
        lastWeekRecap: null,
        weekPresentation: IDLE_WEEK_PRESENTATION,
        isPerkDraftModalOpen: false,
      };
    }),

  startNewCareer: (options: {
    playerName: string;
    careerGoalId: CareerGoalId;
    backgroundId?: string;
    activeModifiers?: string[];
  }) =>
    set((state) => ({
      ...startNewCareerTransition(state, options),
      lastWeekRecap: null,
      weekPresentation: IDLE_WEEK_PRESENTATION,
      isPerkDraftModalOpen: false,
    })),

  enterCareerSetup: () =>
    set((state) => ({
      ...enterCareerSetupTransition(state),
      lastWeekRecap: null,
      weekPresentation: IDLE_WEEK_PRESENTATION,
      isPerkDraftModalOpen: false,
    })),

  continueEndlessMode: (): ActionResult => {
    const result = continueEndlessModeTransition(get());
    if (!result.ok) {
      return { success: false, error: result.error };
    }
    set({
      isEndlessMode: result.state.isEndlessMode,
      runStatus: result.state.runStatus,
      activeScorecard: result.state.activeScorecard,
    });
    emitFeedback([{ type: "endlessMode" }]);
    return { success: true };
  },
});
