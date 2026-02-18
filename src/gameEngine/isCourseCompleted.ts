import type { Course } from "./interfaces/Course";
import type { Player } from "./interfaces/Player";

export function isCourseCompleted(player: Player, course: Course): boolean {
  return player.completedCoursesIds.some((id) => id === course.id);
}
