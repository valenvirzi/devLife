import { POLYGLOT_TARGET_SKILL } from "./careerLifecycle";
import { COURSES, FREE_COURSES } from "./coursesGeneration";
import type { CareerRunState } from "./initialRun";
import type { Course } from "./interfaces/Course";
import { isCourseAvailable } from "./isCourseAvailable";
import { isCourseCompleted } from "./isCourseCompleted";
import { buildPromotedJob } from "./jobEngine";
import { getEffectiveCourseCost } from "./perks";

export type CourseRecommendationReason = "promotion" | "goal";

export type CourseSkillCategory = "specializations" | "languages" | "frameworks";

export interface CourseRecommendation {
  course: Course;
  courseId: string;
  tech: string;
  category: CourseSkillCategory;
  tier: number;
  gap: number;
  reason: CourseRecommendationReason;
}

type RecommendCoursesState = Pick<
  CareerRunState,
  "player" | "currentJob" | "careerGoalId" | "currentCourse"
>;

interface SkillGap {
  category: CourseSkillCategory;
  tech: string;
  gap: number;
  reason: CourseRecommendationReason;
}

const CATEGORY_PRIORITY: Record<CourseSkillCategory, number> = {
  specializations: 0,
  languages: 1,
  frameworks: 2,
};

function getCoursePoolByCategory(
  pool: typeof COURSES,
  category: CourseSkillCategory,
): Record<string, Course[]> {
  if (category === "specializations") return pool.specializationsCourses;
  if (category === "languages") return pool.languagesCourses;
  return pool.frameworksCourses;
}

function getPlayerSkillValue(
  state: RecommendCoursesState,
  category: CourseSkillCategory,
  tech: string,
): number {
  return state.player.skills[category][tech] ?? 0;
}

function collectSkillGaps(state: RecommendCoursesState): SkillGap[] {
  const gapsByKey = new Map<string, SkillGap>();

  const recordGap = (
    category: CourseSkillCategory,
    tech: string,
    required: number,
    reason: CourseRecommendationReason,
  ) => {
    const current = getPlayerSkillValue(state, category, tech);
    const gap = Math.max(0, Math.ceil(required - current));
    if (gap <= 0) return;

    const key = `${category}:${tech}`;
    const existing = gapsByKey.get(key);
    if (!existing || gap > existing.gap) {
      gapsByKey.set(key, { category, tech, gap, reason });
    }
  };

  // 1. Next promotion requirements (if employed and a promotion path exists)
  if (state.currentJob) {
    const promoted = buildPromotedJob(state.currentJob, state.player);
    if (promoted) {
      const reqs = promoted.job.requirements;
      for (const [tech, required] of Object.entries(reqs.specializations ?? {})) {
        recordGap("specializations", tech, required, "promotion");
      }
      for (const [tech, required] of Object.entries(reqs.languages ?? {})) {
        recordGap("languages", tech, required, "promotion");
      }
      for (const [tech, required] of Object.entries(reqs.frameworks ?? {})) {
        recordGap("frameworks", tech, required, "promotion");
      }
    }
  }

  // 2. Career Goal skill requirements
  if (state.careerGoalId === "full_stack_polyglot") {
    recordGap("specializations", "frontEnd", POLYGLOT_TARGET_SKILL, "goal");
    recordGap("specializations", "backEnd", POLYGLOT_TARGET_SKILL, "goal");
  }

  return Array.from(gapsByKey.values());
}

function pickBestAvailableCourseForTech(
  state: RecommendCoursesState,
  category: CourseSkillCategory,
  tech: string,
): Course | null {
  const paidTrack = getCoursePoolByCategory(COURSES, category)[tech] ?? [];
  const freeTrack = getCoursePoolByCategory(FREE_COURSES, category)[tech] ?? [];
  const tierCount = Math.max(paidTrack.length, freeTrack.length);

  for (let i = 0; i < tierCount; i += 1) {
    const paid = paidTrack[i];
    const free = freeTrack[i];

    const paidAvailable =
      paid != null &&
      !isCourseCompleted(state.player, paid) &&
      state.currentCourse?.id !== paid.id &&
      isCourseAvailable(state.player, paid);

    const freeAvailable =
      free != null &&
      !isCourseCompleted(state.player, free) &&
      state.currentCourse?.id !== free.id &&
      isCourseAvailable(state.player, free);

    if (!paidAvailable && !freeAvailable) continue;

    if (paidAvailable && paid) {
      const effectiveCost = getEffectiveCourseCost(state.player, paid.cost);
      if (state.player.money >= effectiveCost) {
        return paid;
      }
    }

    if (freeAvailable && free) {
      return free;
    }

    if (paidAvailable && paid) {
      return paid;
    }
  }

  return null;
}

/**
 * Pure engine function that recommends up to `maxRecommendations` available courses
 * closing the biggest skill gaps for the player's next promotion or Career Goal.
 */
export function recommendCourses(
  state: RecommendCoursesState,
  maxRecommendations = 3,
): CourseRecommendation[] {
  if (maxRecommendations <= 0) return [];

  const gaps = collectSkillGaps(state);
  if (gaps.length === 0) return [];

  gaps.sort((a, b) => {
    if (b.gap !== a.gap) return b.gap - a.gap;
    if (CATEGORY_PRIORITY[a.category] !== CATEGORY_PRIORITY[b.category]) {
      return CATEGORY_PRIORITY[a.category] - CATEGORY_PRIORITY[b.category];
    }
    return a.tech.localeCompare(b.tech);
  });

  const recommendations: CourseRecommendation[] = [];
  for (const item of gaps) {
    if (recommendations.length >= maxRecommendations) break;
    const course = pickBestAvailableCourseForTech(
      state,
      item.category,
      item.tech,
    );
    if (!course) continue;
    recommendations.push({
      course,
      courseId: course.id,
      tech: item.tech,
      category: item.category,
      tier: course.difficulty,
      gap: item.gap,
      reason: item.reason,
    });
  }

  return recommendations;
}
