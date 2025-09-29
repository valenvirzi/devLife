import type { Course } from "./Course";
import type { Job } from "./Job";
import type { Player } from "./Player";
import type { Task } from "./Task";

export interface Game {
  // Player state
  player: Player;
  // In-Game Time
  currentWeek: number;
  // Player's current job
  currentJob: Job | null;
  currentJobTask: Task | null;
  // Jobs on the job search
  availableJobs: Job[];
  // Courses
  currentCourse: Course | null;
  currentCourseProgress: number;
  // Projects TODO:
  // currentPersonalProject: Project | null;
  // Items TODO:

  // Relationships TODO:

  // Settings TODO:
  language: string;
  soundLevel: number;
  musicLevel: number;
}
