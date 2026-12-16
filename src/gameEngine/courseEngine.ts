import type { WeekRecapAlert } from "./advanceWeek";
import { generateFinalProject } from "./finalProjectGeneration";
import type { CareerRunState } from "./initialRun";
import type { Course } from "./interfaces/Course";
import type { FinalProject } from "./interfaces/FinalProject";
import { isCourseAvailable } from "./isCourseAvailable";
import { isCourseCompleted } from "./isCourseCompleted";
import {
  applyPerkXpBonus,
  getEffectiveWorkEnergyCost,
  rollLuckyBreakCrit,
} from "./perks";
import { addExpToPlayer } from "./playerExpFunctions";
import { increasePlayerSkills } from "./playerSkillsFunctions";
import { updateMainStat } from "./playerStatsFunctions";

export const COURSE_EXPIRY_FOCUS_PENALTY = 10;

export type EnrollInCourseErrorCode =
  | "notEnoughMoney"
  | "courseAlreadyCompleted"
  | "courseLocked"
  | "courseAlreadyEnrolled";

export type EnrollInCourseResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      course: Course;
      finalProject: FinalProject;
      costPaid: number;
    }
  | {
      ok: false;
      error: EnrollInCourseErrorCode;
    };

export type DropCurrentCourseErrorCode = "noActiveCourse";

export type DropCurrentCourseResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      droppedCourse: Course;
    }
  | {
      ok: false;
      error: DropCurrentCourseErrorCode;
    };

export function enrollInCourse<T extends CareerRunState>(
  state: T,
  course: Course,
): EnrollInCourseResult<T> {
  if (isCourseCompleted(state.player, course)) {
    return { ok: false, error: "courseAlreadyCompleted" };
  }

  if (state.currentCourse?.id === course.id) {
    return { ok: false, error: "courseAlreadyEnrolled" };
  }

  if (!isCourseAvailable(state.player, course)) {
    return { ok: false, error: "courseLocked" };
  }

  if (state.player.money < course.cost) {
    return { ok: false, error: "notEnoughMoney" };
  }

  const enrolledCourse: Course = {
    ...course,
    statImpact: { ...course.statImpact },
  };
  const finalProject = generateFinalProject(enrolledCourse);

  return {
    ok: true,
    state: {
      ...state,
      player: {
        ...state.player,
        money: state.player.money - course.cost,
      },
      currentCourse: enrolledCourse,
      currentCourseFinalProject: finalProject,
    },
    course: enrolledCourse,
    finalProject,
    costPaid: course.cost,
  };
}

export function dropCurrentCourse<T extends CareerRunState>(
  state: T,
): DropCurrentCourseResult<T> {
  if (!state.currentCourse) {
    return { ok: false, error: "noActiveCourse" };
  }

  return {
    ok: true,
    state: {
      ...state,
      currentCourse: null,
      currentCourseFinalProject: null,
    },
    droppedCourse: state.currentCourse,
  };
}

export type WorkOnFinalProjectErrorCode =
  | "noActiveFinalProject"
  | "finalProjectAlreadyCompleted"
  | "notEnoughEnergy";

export type WorkOnFinalProjectResult<
  T extends CareerRunState = CareerRunState,
> =
  | {
      ok: true;
      state: T;
      energySpent: number;
      progressAdded: number;
      bonusProgressApplied: number;
      wasCritical: boolean;
      critBonus: number;
      isCompleted: boolean;
    }
  | {
      ok: false;
      error: WorkOnFinalProjectErrorCode;
    };

export type ClaimCourseRewardsErrorCode =
  | "noActiveCourse"
  | "finalProjectNotCompleted";

export type ClaimCourseRewardsResult<
  T extends CareerRunState = CareerRunState,
> =
  | {
      ok: true;
      state: T;
      completedCourse: Course;
      rewardExp: number;
      learningSkillGain: number;
      skillImpact: Course["skillImpact"];
      skillsGained: Record<string, number>;
    }
  | {
      ok: false;
      error: ClaimCourseRewardsErrorCode;
    };

export function workOnCourseFinalProject<T extends CareerRunState>(
  state: T,
  bonusProgress = 0,
  rng: () => number = Math.random,
): WorkOnFinalProjectResult<T> {
  const { currentCourse, currentCourseFinalProject, player } = state;

  if (!currentCourse || !currentCourseFinalProject) {
    return { ok: false, error: "noActiveFinalProject" };
  }

  if (
    currentCourseFinalProject.currentProgress >=
    currentCourseFinalProject.requiredProgress
  ) {
    return { ok: false, error: "finalProjectAlreadyCompleted" };
  }

  const energyCost = getEffectiveWorkEnergyCost(
    player,
    Math.max(0, currentCourse.statImpact.energy),
  );
  if (updateMainStat(player.currentEnergy, { cost: energyCost }) < 0) {
    return { ok: false, error: "notEnoughEnergy" };
  }

  const baseProgress = player.learningSkills;
  const { wasCritical, critBonus } = rollLuckyBreakCrit(
    player,
    baseProgress,
    rng,
  );
  const safeBonus = Math.max(0, bonusProgress) + critBonus;
  const nextProgress = Math.min(
    currentCourseFinalProject.requiredProgress,
    currentCourseFinalProject.currentProgress + baseProgress + safeBonus,
  );
  const nextEnergy = updateMainStat(player.currentEnergy, {
    cost: energyCost,
    max: player.energyMax,
  });
  const isCompleted = nextProgress >= currentCourseFinalProject.requiredProgress;

  return {
    ok: true,
    state: {
      ...state,
      player: {
        ...player,
        currentEnergy: nextEnergy,
      },
      currentCourseFinalProject: {
        ...currentCourseFinalProject,
        currentProgress: nextProgress,
      },
    },
    energySpent: player.currentEnergy - nextEnergy,
    progressAdded: nextProgress - currentCourseFinalProject.currentProgress,
    bonusProgressApplied: safeBonus,
    wasCritical,
    critBonus,
    isCompleted,
  };
}

export function claimCourseFinalProjectRewards<T extends CareerRunState>(
  state: T,
): ClaimCourseRewardsResult<T> {
  const { currentCourse, currentCourseFinalProject, player } = state;

  if (!currentCourse || !currentCourseFinalProject) {
    return { ok: false, error: "noActiveCourse" };
  }

  if (
    currentCourseFinalProject.currentProgress <
    currentCourseFinalProject.requiredProgress
  ) {
    return { ok: false, error: "finalProjectNotCompleted" };
  }

  const rewardExp = applyPerkXpBonus(player, currentCourse.rewardExp);
  const updatedXpPlayer = addExpToPlayer(player, rewardExp);
  const updatedSkills = increasePlayerSkills(player, currentCourse.skillImpact);
  const completedCoursesIds = player.completedCoursesIds.includes(
    currentCourse.id,
  )
    ? player.completedCoursesIds
    : [...player.completedCoursesIds, currentCourse.id];
  const programmingSkillsGained =
    currentCourse.cost > 0 && currentCourse.difficulty >= 3 ? 1 : 0;
  const skillsGained: Record<string, number> = {
    learningSkills: 1,
  };
  if (programmingSkillsGained > 0) {
    skillsGained.programmingSkills = programmingSkillsGained;
  }
  for (const category of Object.keys(currentCourse.skillImpact)) {
    const gains = currentCourse.skillImpact[
      category as keyof Course["skillImpact"]
    ];
    if (gains) {
      for (const [skill, gain] of Object.entries(gains)) {
        skillsGained[skill] = gain;
      }
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      player: {
        ...player,
        ...updatedXpPlayer,
        learningSkills: player.learningSkills + 1,
        programmingSkills:
          player.programmingSkills + programmingSkillsGained,
        skills: updatedSkills,
        completedCoursesIds,
      },
      currentCourse: null,
      currentCourseFinalProject: null,
    },
    completedCourse: currentCourse,
    rewardExp,
    learningSkillGain: 1,
    skillImpact: currentCourse.skillImpact,
    skillsGained,
  };
}

export interface AdvanceCourseDeadlineResult {
  currentCourse: Course | null;
  currentCourseFinalProject: FinalProject | null;
  expiredCourse: Course | null;
  focusPenalty: number;
  alert: WeekRecapAlert | null;
}

export function advanceCourseDeadline(
  currentCourse: Course | null,
  currentCourseFinalProject: FinalProject | null,
): AdvanceCourseDeadlineResult {
  if (!currentCourse) {
    return {
      currentCourse: null,
      currentCourseFinalProject: null,
      expiredCourse: null,
      focusPenalty: 0,
      alert: null,
    };
  }

  const remainingWeeks = Math.max(0, currentCourse.duration - 1);
  const isFinalProjectComplete =
    currentCourseFinalProject !== null &&
    currentCourseFinalProject.currentProgress >=
      currentCourseFinalProject.requiredProgress;

  if (remainingWeeks === 0 && !isFinalProjectComplete) {
    return {
      currentCourse: null,
      currentCourseFinalProject: null,
      expiredCourse: currentCourse,
      focusPenalty: COURSE_EXPIRY_FOCUS_PENALTY,
      alert: {
        id: "course_expired",
        severity: "warning",
        titleKey: "courses:courses.deadlineMissedTitle",
        messageKey: "courses:courses.deadlineMissedMessage",
        params: {
          focusPenalty: COURSE_EXPIRY_FOCUS_PENALTY,
        },
      },
    };
  }

  return {
    currentCourse: {
      ...currentCourse,
      duration: remainingWeeks,
    },
    currentCourseFinalProject,
    expiredCourse: null,
    focusPenalty: 0,
    alert: null,
  };
}
