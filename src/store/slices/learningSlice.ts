import type { Course } from "../../gameEngine/interfaces/Course";
import {
  claimCourseFinalProjectRewards as claimCourseFinalProjectRewardsTransition,
  dropCurrentCourse as dropCurrentCourseTransition,
  enrollInCourse as enrollInCourseTransition,
  workOnCourseFinalProject as workOnCourseFinalProjectTransition,
  crunchCourseFinalProject as crunchCourseFinalProjectTransition,
} from "../../gameEngine/courseEngine";
import { checkImmediateCareerGoalVictory } from "../../gameEngine/careerLifecycle";
import type {
  ActionResult,
  ClaimCourseActionResult,
  WorkProjectActionResult,
} from "../actionResults";
import {
  notifyAchievementUnlocks,
  notifySkillGains,
  notifyWorkSession,
  toAchievementPatch,
  type GameSliceCreator,
} from "./shared";
import { emitFeedback } from "../../feedback/feedbackBus";
import { FEEDBACK_ANCHORS } from "../../feedback/feedbackAnchors";

/** Learning actions: course enrollment and final-project work. */
export interface LearningSlice {
  enrollInCourse: (course: Course) => ActionResult;
  dropCurrentCourse: () => ActionResult;
  addProgressToCurrentCourseFinalProject: (
    bonusProgress?: number,
  ) => WorkProjectActionResult;
  crunchCurrentCourseFinalProject: (
    bonusProgress?: number,
  ) => WorkProjectActionResult;
  claimCompletedCourseRewards: () => ClaimCourseActionResult;
}

export const createLearningSlice: GameSliceCreator<LearningSlice> = (
  set,
  get,
) => ({
  enrollInCourse: (course): ActionResult => {
    const result = enrollInCourseTransition(get(), course);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({
      player: result.state.player,
      currentCourse: result.state.currentCourse,
      currentCourseFinalProject: result.state.currentCourseFinalProject,
    });
    emitFeedback([{ type: "courseEnrolled", courseName: course.titlePrefix }]);
    return { success: true };
  },

  dropCurrentCourse: (): ActionResult => {
    const result = dropCurrentCourseTransition(get());
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({
      currentCourse: result.state.currentCourse,
      currentCourseFinalProject: result.state.currentCourseFinalProject,
    });
    emitFeedback([{ type: "courseDropped" }]);
    return { success: true };
  },

  addProgressToCurrentCourseFinalProject: (
    bonusProgress = 0,
  ): WorkProjectActionResult => {
    const result = workOnCourseFinalProjectTransition(get(), bonusProgress);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({
      player: result.state.player,
      currentCourseFinalProject: result.state.currentCourseFinalProject,
    });
    notifyWorkSession({
      energySpent: result.energySpent,
      progressAdded: result.progressAdded,
      anchor: FEEDBACK_ANCHORS.courseFinalProject,
    });
    if (result.wasCritical) {
      emitFeedback([{ type: "crit", amount: result.critBonus, anchor: FEEDBACK_ANCHORS.courseFinalProject }]);
    }
    if (result.isCompleted) {
      emitFeedback([{ type: "taskComplete" }]);
    }
    return {
      success: true,
      progressAdded: result.progressAdded,
      bonusProgressApplied: result.bonusProgressApplied,
      wasCritical: result.wasCritical,
      critBonus: result.critBonus,
      energySpent: result.energySpent,
      isCompleted: result.isCompleted,
      sessionsCompleted: result.sessionsCompleted,
      critSessions: result.critSessions,
    };
  },

  crunchCurrentCourseFinalProject: (
    bonusProgress = 0,
  ): WorkProjectActionResult => {
    const result = crunchCourseFinalProjectTransition(get(), bonusProgress);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({
      player: result.state.player,
      currentCourseFinalProject: result.state.currentCourseFinalProject,
    });
    notifyWorkSession({
      energySpent: result.energySpent,
      progressAdded: result.progressAdded,
      anchor: FEEDBACK_ANCHORS.courseFinalProject,
    });
    if (result.wasCritical) {
      emitFeedback([{ type: "crit", amount: result.critBonus, anchor: FEEDBACK_ANCHORS.courseFinalProject }]);
    }
    if (result.isCompleted) {
      emitFeedback([{ type: "taskComplete" }]);
    }
    return {
      success: true,
      progressAdded: result.progressAdded,
      bonusProgressApplied: result.bonusProgressApplied,
      wasCritical: result.wasCritical,
      critBonus: result.critBonus,
      energySpent: result.energySpent,
      isCompleted: result.isCompleted,
      sessionsCompleted: result.sessionsCompleted,
      critSessions: result.critSessions,
    };
  },

  claimCompletedCourseRewards: (): ClaimCourseActionResult => {
    const completedCourseName = get().currentCourse?.titlePrefix;
    const levelBefore = get().player.level;
    const result = claimCourseFinalProjectRewardsTransition(get());
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const checked = checkImmediateCareerGoalVictory(result.state);
    const { patch, newlyUnlocked } = toAchievementPatch(checked.state);
    set(patch);
    notifyAchievementUnlocks(newlyUnlocked);
    emitFeedback([{ type: "courseComplete", courseName: completedCourseName, xp: result.rewardExp }]);
    if (checked.state.player.level > levelBefore) {
      emitFeedback([{ type: "levelUp", level: checked.state.player.level }]);
    }
    notifySkillGains(result.skillsGained);
    return {
      success: true,
      skillsGained: result.skillsGained,
      rewardExp: result.rewardExp,
      learningSkillGain: result.learningSkillGain,
    };
  },
});
