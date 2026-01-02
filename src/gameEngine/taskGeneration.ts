import type { Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";
import type { Task } from "./interfaces/Task";

const TASK_NAMES: string[][] = [
  [
    "Review and Update All Documentation for Module X",
    "Patch Security Flaw in Secondary Service Layer",
    "Standardize User Interface Component Library (V2)",
    "Implement Basic Telemetry and Logging for New Endpoint",
    "Resolve Three Triage-Priority Production Incidents",
    "Migrate Legacy Configuration Files to New Format",
    "Deploy Hotfix to Address Critical Bug Report",
  ],
  [
    "Integrate Third-Party API for Data Enrichment",
    "Develop End-to-End Testing Suite for Core Service",
    "Refactor Outdated Monolithic Logic into Modular Components",
    "Design and Build a New Real-Time Dashboard",
    "Formalize and Automate Deployment Pipeline Stage",
    "Establish Centralized Error Handling Across All Applications",
    "Implement Access Control Layer for Role-Based Permissions",
  ],
  [
    "Architect and Deploy Multi-Region Disaster Recovery Solution",
    "Implement Comprehensive Database Sharding Strategy",
    "Optimize System Performance to Achieve Target Latency (Sub-50ms)",
    "Lead Migration from Current Cloud Provider to a New Platform",
    "Define and Enforce New Global Security Policy",
    "Re-engineer Core Data Ingestion Pipeline for Scale",
    "Execute Major Technical Debt Reduction Initiative",
  ],
];

export function generateTask(player: Player, currentJob: Job): Task {
  const PLAYER_CAPABILITIES_TASK_THRESHOLD_EASY_NORMAL = 30;
  const PLAYER_CAPABILITIES_TASK_THRESHOLD_NORMAL_HARD = 60;

  const TASK_BASE_DURATION = 2; // in weeks
  const TASK_BASE_PROGRESS = 25;
  const TASK_BASE_PROGRESS_MODIFIER = 3;
  const TASK_STARTING_PROGRESS = 0;
  const TASK_BASE_PAYMENT = 100;
  const TASK_PAYMENT_MODIFIER = 3.5;

  const playerCapabilities =
    player.programmingSkills < PLAYER_CAPABILITIES_TASK_THRESHOLD_EASY_NORMAL
      ? 1
      : player.programmingSkills <
          PLAYER_CAPABILITIES_TASK_THRESHOLD_NORMAL_HARD
        ? 2
        : 3;
  const taskDifficulty = Math.floor(Math.random() * playerCapabilities) + 1;
  const taskName =
    TASK_NAMES[taskDifficulty - 1][
      Math.floor(Math.random() * TASK_NAMES[taskDifficulty - 1].length)
    ];
  const generatedTask: Task = {
    name: taskName,
    duration: TASK_BASE_DURATION * taskDifficulty,
    requiredProgress:
      TASK_BASE_PROGRESS * TASK_BASE_PROGRESS_MODIFIER ** taskDifficulty, // TODO: Think about some minigames to add more progress to the tasks. (Possible results: 75, 225 & 675)
    currentProgress: TASK_STARTING_PROGRESS,
    costPerProgress: currentJob.statImpact.energy,
    rewardMoney:
      Math.round(
        (TASK_BASE_PAYMENT *
          currentJob.salaryModifier *
          TASK_PAYMENT_MODIFIER ** taskDifficulty) /
          100, // Dividing to avoid dealing with decimals in money
      ) * 100, // Multiplying back to have rounded money values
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
//   rewardMoney: number;
//   difficulty: number;
// }
