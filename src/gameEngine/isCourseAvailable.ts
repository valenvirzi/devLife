import type { Course } from "./interfaces/Course";
import type { Player } from "./interfaces/Player";

export function isCourseAvailable(player: Player, course: Course): boolean {
  if (player.completedCoursesIds.some((id) => id === course.id)) {
    return false;
  }
  if (course.difficulty > 1) {
    for (const id of player.completedCoursesIds) {
      if (
        id.includes(course.tech) &&
        id.includes((course.difficulty - 1).toString()) &&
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
