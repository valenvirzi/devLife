import type { Course } from "./interfaces/Course";
import type { FinalProject } from "./interfaces/FinalProject";

export function generateFinalProject(currentCourse: Course): FinalProject {
  const projectIndex = Math.min(
    Math.floor(currentCourse.difficulty - 1),
    4,
  );
  const titleKey =
    "courses:courses.finalProjects." +
    currentCourse.category +
    "." +
    currentCourse.tech +
    "." +
    projectIndex +
    ".title";
  const descriptionKey =
    "courses:courses.finalProjects." +
    currentCourse.category +
    "." +
    currentCourse.tech +
    "." +
    projectIndex +
    ".description";

  if (
    currentCourse.category !== "languages" &&
    currentCourse.category !== "frameworks" &&
    currentCourse.category !== "specializations"
  ) {
    throw new Error(`Unknown course category: ${currentCourse.category}`);
  }

  return {
    id: `finalProject-${currentCourse.id}`,
    title: titleKey,
    description: descriptionKey,
    titleKey,
    descriptionKey,
    requiredProgress: 175 * currentCourse.difficulty,
    currentProgress: 0,
    difficulty: currentCourse.difficulty,
  };
}
