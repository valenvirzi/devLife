import type { Course } from "./interfaces/Course";
import type { Player } from "./interfaces/Player";

export function isCourseAvailable(
  player: Player,
  course: Course,
  freeCourseTier = 1,
): boolean {
  if (player.completedCoursesIds.some((id) => id === course.id)) {
    return false;
  }
  if (course.difficulty <= freeCourseTier) {
    return true;
  }
  if (course.difficulty > 1) {
    const requiredPreviousDifficulty = course.difficulty - 1;
    for (const id of player.completedCoursesIds) {
      const [completedTech, completedDifficulty] = id.split("-");
      if (
        completedTech === course.tech &&
        Number(completedDifficulty) === requiredPreviousDifficulty &&
        id !== course.id
      ) {
        return true;
      }
    }
    return false;
  } else {
    return true;
  }
}
