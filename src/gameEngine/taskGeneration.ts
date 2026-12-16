import type { Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";
import type { Task } from "./interfaces/Task";

const TASK_NAMES: string[][] = [
  [
    "jobs:taskNames.easy.reviewDocumentation",
    "jobs:taskNames.easy.patchSecurity",
    "jobs:taskNames.easy.standardizeUi",
    "jobs:taskNames.easy.addTelemetry",
    "jobs:taskNames.easy.resolveIncidents",
    "jobs:taskNames.easy.migrateConfig",
    "jobs:taskNames.easy.deployHotfix",
  ],
  [
    "jobs:taskNames.normal.integrateApi",
    "jobs:taskNames.normal.buildTestSuite",
    "jobs:taskNames.normal.refactorMonolith",
    "jobs:taskNames.normal.buildDashboard",
    "jobs:taskNames.normal.automateDeployment",
    "jobs:taskNames.normal.centralizeErrors",
    "jobs:taskNames.normal.addAccessControl",
  ],
  [
    "jobs:taskNames.hard.disasterRecovery",
    "jobs:taskNames.hard.databaseSharding",
    "jobs:taskNames.hard.optimizeLatency",
    "jobs:taskNames.hard.cloudMigration",
    "jobs:taskNames.hard.securityPolicy",
    "jobs:taskNames.hard.ingestionPipeline",
    "jobs:taskNames.hard.reduceTechDebt",
  ],
];

export function generateTask(
  player: Player,
  currentJob: Job,
  rng: () => number = Math.random,
): Task {
  const PLAYER_CAPABILITIES_TASK_THRESHOLD_EASY_NORMAL = 30;
  const PLAYER_CAPABILITIES_TASK_THRESHOLD_NORMAL_HARD = 60;

  const TASK_BASE_DURATION = 2; // in weeks
  const TASK_BASE_PROGRESS = 25;
  const TASK_BASE_PROGRESS_MODIFIER = 3;
  const TASK_STARTING_PROGRESS = 0;
  const TASK_BASE_EXPERIENCE = 15;
  const TASK_EXPERIENCE_MODIFIER = 3;

  const playerCapabilities =
    player.programmingSkills < PLAYER_CAPABILITIES_TASK_THRESHOLD_EASY_NORMAL
      ? 1
      : player.programmingSkills <
          PLAYER_CAPABILITIES_TASK_THRESHOLD_NORMAL_HARD
        ? 2
        : 3;
  const taskDifficulty = Math.min(
    playerCapabilities,
    Math.max(1, Math.floor(rng() * playerCapabilities) + 1),
  );
  const difficultyPool = TASK_NAMES[taskDifficulty - 1];
  const taskNameKey =
    difficultyPool[
      Math.min(
        difficultyPool.length - 1,
        Math.max(0, Math.floor(rng() * difficultyPool.length)),
      )
    ];
  const generatedTask: Task = {
    name: taskNameKey,
    nameKey: taskNameKey,
    duration: TASK_BASE_DURATION * taskDifficulty,
    requiredProgress:
      TASK_BASE_PROGRESS * TASK_BASE_PROGRESS_MODIFIER ** taskDifficulty,
    // TODO: Think about some minigames to add more progress to the tasks. (Possible results: 75, 225 & 675)
    currentProgress: TASK_STARTING_PROGRESS,
    costPerProgress: currentJob.statImpact.energy,
    rewardExp:
      Math.round(
        (TASK_BASE_EXPERIENCE *
          currentJob.salaryModifier *
          TASK_EXPERIENCE_MODIFIER ** taskDifficulty) /
          10,
      ) * 10,
    difficulty: taskDifficulty,
  };
  return generatedTask;
}

// export interface Task {
//   name: string;
//   duration: number;
//   requiredProgress: number;
//   currentProgress: number;
//   costPerProgress: number;
//   rewardExp: number;
//   difficulty: number;
// }
