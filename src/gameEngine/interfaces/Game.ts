import type { Job } from "./Job";
import type { Player } from "./Player";

export interface Game {
  // Player state
  player: Player;
  // In-Game Time
  currentWeek: number;
  // Player's current job
  currentJob: Job;
  // Jobs on the job search
  availableJobs: Job[];
}
