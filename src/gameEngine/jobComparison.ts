import {
  FRAMEWORKS,
  LANGUAGES,
  SPECIALIZATIONS,
} from "./coursesGeneration";
import type { CourseSkillCategory } from "./courseRecommendations";
import type { Job } from "./interfaces/Job";
import type { ApplicationGap } from "./jobApplications";

export interface JobComparison {
  salaryDelta: number;
  /** Positive means the offer drains MORE Focus per week (higher stress). */
  focusStressDelta: number;
  /** Positive means the offer costs MORE Energy per task session. */
  energyCostDelta: number;
  xpBonusDelta: number;
  softSkillsDelta: number;
}

export interface CourseTrackTarget {
  family: "all" | CourseSkillCategory;
  tech?: string;
}

/**
 * Compares a job offer against the player's current job.
 * Returns null when the player is unemployed or comparing the same job.
 */
export function compareJobOffer(
  offer: Job,
  currentJob: Job | null,
): JobComparison | null {
  if (!currentJob || offer.id === currentJob.id) {
    return null;
  }

  return {
    salaryDelta: offer.salary - currentJob.salary,
    focusStressDelta: offer.statImpact.focus - currentJob.statImpact.focus,
    energyCostDelta: offer.statImpact.energy - currentJob.statImpact.energy,
    xpBonusDelta:
      Math.round(
        ((offer.statImpact.learningSkills ?? 0) -
          (currentJob.statImpact.learningSkills ?? 0)) *
          100,
      ) / 100,
    softSkillsDelta:
      Math.round(
        ((offer.statImpact.softSkills ?? 0) -
          (currentJob.statImpact.softSkills ?? 0)) *
          100,
      ) / 100,
  };
}

/**
 * Resolves the `/courses` track target that best closes a rejection's biggest gap.
 * Returns null for non-course gaps (experience, competition, softSkills).
 */
export function resolveCourseTrackForGap(
  gap: ApplicationGap,
): CourseTrackTarget | null {
  if (gap.kind === "skill" && gap.skillKey) {
    if (SPECIALIZATIONS.includes(gap.skillKey)) {
      return { family: "specializations", tech: gap.skillKey };
    }
    if (LANGUAGES.includes(gap.skillKey)) {
      return { family: "languages", tech: gap.skillKey };
    }
    if (FRAMEWORKS.includes(gap.skillKey)) {
      return { family: "frameworks", tech: gap.skillKey };
    }
    return { family: "all" };
  }

  if (gap.kind === "programmingSkills") {
    return { family: "all" };
  }

  return null;
}
