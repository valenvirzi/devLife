import type { Course } from "./interfaces/Course";
import type { Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";
import type { Task } from "./interfaces/Task";
import type { FinalProject } from "./interfaces/FinalProject";

export function getJobTaskSessionProgress(player: Player, job: Job): number {
  const trackLevels: number[] = [];

  for (const [key, required] of Object.entries(job.requirements.specializations ?? {})) {
    if (required > 0) {
      trackLevels.push(player.skills.specializations[key] ?? 0);
    }
  }
  for (const [key, required] of Object.entries(job.requirements.languages ?? {})) {
    if (required > 0) {
      trackLevels.push(player.skills.languages[key] ?? 0);
    }
  }
  for (const [key, required] of Object.entries(job.requirements.frameworks ?? {})) {
    if (required > 0) {
      trackLevels.push(player.skills.frameworks[key] ?? 0);
    }
  }

  const trackAverage =
    trackLevels.length > 0
      ? trackLevels.reduce((sum, level) => sum + level, 0) / trackLevels.length
      : 0;
  const trackMatchBonus = Math.max(
    0,
    Math.floor((trackAverage - player.programmingSkills) * 0.25),
  );

  return Math.max(1, player.programmingSkills + trackMatchBonus);
}

export function getFinalProjectSessionProgress(
  player: Player,
  course: Course,
): number {
  const techSkill =
    course.category === "languages"
      ? player.skills.languages[course.tech]
      : course.category === "frameworks"
        ? player.skills.frameworks[course.tech]
        : player.skills.specializations[course.tech];
  const trackMatchBonus =
    typeof techSkill === "number"
      ? Math.max(0, Math.floor((techSkill - player.learningSkills) * 0.25))
      : 0;

  return Math.max(1, player.learningSkills + trackMatchBonus);
}

export function getSessionsLeft(
  currentProgress: number,
  requiredProgress: number,
  sessionProgress: number,
): number {
  if (currentProgress >= requiredProgress) return 0;
  return Math.ceil(
    (requiredProgress - Math.max(0, currentProgress)) /
      Math.max(1, sessionProgress),
  );
}

export function getTaskSessionsLeft(
  player: Player,
  job: Job,
  task: Task,
): number {
  return getSessionsLeft(
    task.currentProgress,
    task.requiredProgress,
    getJobTaskSessionProgress(player, job),
  );
}

export function getFinalProjectSessionsLeft(
  player: Player,
  course: Course,
  project: FinalProject,
): number {
  return getSessionsLeft(
    project.currentProgress,
    project.requiredProgress,
    getFinalProjectSessionProgress(player, course),
  );
}
