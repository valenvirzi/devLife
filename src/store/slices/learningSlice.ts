import type { Course } from "../../gameEngine/interfaces/Course";
import {
  claimCourseFinalProjectRewards as claimCourseFinalProjectRewardsTransition,
  dropCurrentCourse as dropCurrentCourseTransition,
  enrollInCourse as enrollInCourseTransition,
  workOnCourseFinalProject as workOnCourseFinalProjectTransition,
} from "../../gameEngine/courseEngine";
import { checkImmediateCareerGoalVictory } from "../../gameEngine/careerLifecycle";
import type { ActionResult, WorkProjectActionResult } from "../actionResults";
import {
  notifyThemeUnlocks,
  toThemeUnlockPatch,
  type GameSliceCreator,
} from "./shared";
import { emitFeedback } from "../../feedback/feedbackBus";

/** Learning actions: course enrollment and final-project work. */
export interface LearningSlice {
  enrollInCourse: (course: Course) => ActionResult;
  dropCurrentCourse: () => ActionResult;
  addProgressToCurrentCourseFinalProject: (
    bonusProgress?: number,
  ) => WorkProjectActionResult;
  claimCompletedCourseRewards: () => ActionResult;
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
    if (result.wasCritical) {
      emitFeedback([{ type: "crit", amount: result.critBonus, anchor: "course-final-project" }]);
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
    };
  },

  claimCompletedCourseRewards: (): ActionResult => {
    const result = claimCourseFinalProjectRewardsTransition(get());
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const checked = checkImmediateCareerGoalVictory(result.state);
    const { patch, newlyUnlocked } = toThemeUnlockPatch(checked.state);
    set(patch);
    notifyThemeUnlocks(newlyUnlocked);
    emitFeedback([{ type: "courseComplete", courseName: get().currentCourse?.titlePrefix }]);
    return { success: true };
  },
});
