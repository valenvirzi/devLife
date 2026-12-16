import type { WeekRecapAlert } from "./advanceWeek";
import { generateFinalProject } from "./finalProjectGeneration";
import type { CareerRunState } from "./initialRun";
import type { Course } from "./interfaces/Course";
import type { FinalProject } from "./interfaces/FinalProject";
import { isCourseAvailable } from "./isCourseAvailable";
import { getFreeCourseTier } from "./runSetup";
import { isCourseCompleted } from "./isCourseCompleted";
import {
  applyPerkXpBonus,
  getEffectiveCourseCost,
  getEffectiveWorkEnergyCost,
  rollLuckyBreakCrit,
} from "./perks";
import { addExpToPlayer } from "./playerExpFunctions";
import { increasePlayerSkills } from "./playerSkillsFunctions";
import { updateMainStat } from "./playerStatsFunctions";
import { appendRunLogEntry, createCourseCompletedLog } from "./runLog";
import {
  getFinalProjectSessionProgress,
  getFinalProjectSessionsLeft,
} from "./workSessions";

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

  if (
    !isCourseAvailable(
      state.player,
      course,
      getFreeCourseTier(state.backgroundId),
    )
  ) {
    return { ok: false, error: "courseLocked" };
  }

  const effectiveCost = getEffectiveCourseCost(state.player, course.cost);
  if (state.player.money < effectiveCost) {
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
        money: state.player.money - effectiveCost,
      },
      currentCourse: enrolledCourse,
      currentCourseFinalProject: finalProject,
    },
    course: enrolledCourse,
    finalProject,
    costPaid: effectiveCost,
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
      sessionsCompleted: number;
      critSessions: number;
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
  sessionCount = 1,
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

  const requestedSessions = Math.max(0, Math.floor(sessionCount));
  const affordableSessions =
    energyCost > 0
      ? Math.floor(player.currentEnergy / energyCost)
      : requestedSessions;
  const sessionsToRun = Math.min(requestedSessions, affordableSessions);

  let nextState = state;
  let totalProgressAdded = 0;
  let totalBonusProgress = 0;
  let totalCritBonus = 0;
  let sessionsCompleted = 0;
  let critSessions = 0;
  let isCompleted = false;

  for (let session = 0; session < sessionsToRun; session += 1) {
    const currentProject = nextState.currentCourseFinalProject;
    if (!currentProject || currentProject.currentProgress >= currentProject.requiredProgress) {
      break;
    }
    if (nextState.player.currentEnergy < energyCost) break;

    const baseProgress = getFinalProjectSessionProgress(
      nextState.player,
      nextState.currentCourse!,
    );
    const { wasCritical, critBonus } = rollLuckyBreakCrit(
      nextState.player,
      baseProgress,
      rng,
    );
    const safeBonus = Math.max(0, bonusProgress) + critBonus;
    const nextProgress = Math.min(
      currentProject.requiredProgress,
      currentProject.currentProgress + baseProgress + safeBonus,
    );
    const nextEnergy = updateMainStat(nextState.player.currentEnergy, {
      cost: energyCost,
      max: nextState.player.energyMax,
    });

    totalProgressAdded += nextProgress - currentProject.currentProgress;
    totalBonusProgress += safeBonus;
    totalCritBonus += critBonus;
    sessionsCompleted += 1;
    if (wasCritical) critSessions += 1;
    isCompleted = nextProgress >= currentProject.requiredProgress;

    nextState = {
      ...nextState,
      player: {
        ...nextState.player,
        currentEnergy: nextEnergy,
      },
      currentCourseFinalProject: {
        ...currentProject,
        currentProgress: nextProgress,
      },
    };
    if (isCompleted) break;
  }

  return {
    ok: true,
    state: nextState,
    energySpent: player.currentEnergy - nextState.player.currentEnergy,
    progressAdded: totalProgressAdded,
    bonusProgressApplied: totalBonusProgress,
    wasCritical: critSessions > 0,
    critBonus: totalCritBonus,
    isCompleted,
    sessionsCompleted,
    critSessions,
  };
}

export function crunchCourseFinalProject<T extends CareerRunState>(
  state: T,
  bonusProgress = 0,
  rng: () => number = Math.random,
): WorkOnFinalProjectResult<T> {
  if (!state.currentCourse || !state.currentCourseFinalProject) {
    return workOnCourseFinalProject(state, bonusProgress, rng, 1);
  }
  const cost = getEffectiveWorkEnergyCost(
    state.player,
    state.currentCourse.statImpact.energy,
  );
  const affordableSessions =
    cost > 0 ? Math.floor(state.player.currentEnergy / cost) : 0;
  const sessionsLeft = getFinalProjectSessionsLeft(
    state.player,
    state.currentCourse,
    state.currentCourseFinalProject,
  );
  return workOnCourseFinalProject(
    state,
    bonusProgress,
    rng,
    Math.max(1, Math.min(affordableSessions, sessionsLeft)),
  );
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
      runLog: appendRunLogEntry(
        state.runLog,
        createCourseCompletedLog(state.currentWeek, {
          courseTitle: currentCourse.titlePrefix,
          courseId: currentCourse.id,
        }),
      ),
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
