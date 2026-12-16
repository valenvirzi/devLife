import { BANKRUPTCY_DEBT_WEEKS_LIMIT, BURNOUT_ZERO_FOCUS_LIMIT } from "./careerLifecycle";
import type { CareerRunState } from "./initialRun";
import { evaluatePromotionReadiness } from "./jobEngine";
import { getEffectiveWorkEnergyCost } from "./perks";
import { getFinalProjectSessionsLeft, getTaskSessionsLeft } from "./workSessions";

/**
 * Pure builder for the Dashboard "This Week" agenda (GDD 06 Â· Dashboard).
 * No React, no store, no randomness: the card maps each item to markup and its
 * inline actions to the same store actions the home screens call.
 */

/** The state the agenda reads. A full `GameState` satisfies it. */
export type AgendaState = CareerRunState;

/** Inline actions, each wired to an existing store action by the card. */
export type AgendaActionKind =
  | "work"
  | "crunch"
  | "focus"
  | "claim"
  | "draft"
  | "request"
  | "search"
  | "browse";

export interface AgendaAction {
  kind: AgendaActionKind;
  /** False when the action is shown but cannot run yet (the card says why). */
  enabled: boolean;
}

export type AgendaWorkKind = "jobTask" | "finalProject";

export type AgendaItem =
  | {
      type: "warning";
      id: "burnout" | "debt";
      /** Weeks already spent in the state. */
      weeks: number;
      /** Weeks after which the run ends. */
      limit: number;
      actions: [];
    }
  | {
      type: "jobTask" | "finalProject";
      id: AgendaWorkKind;
      /** Task name, course title, or null when a localized key is used. */
      name: string;
      nameKey?: string;
      weeksLeft: number;
      sessionsLeft: number;
      progress: number;
      required: number;
      percent: number;
      energyCost: number;
      complete: boolean;
      actions: AgendaAction[];
    }
  | { type: "pendingUpgrade"; id: "pendingUpgrade"; count: number; actions: AgendaAction[] }
  | { type: "promotionReady"; id: "promotionReady"; nextTitle: string; actions: AgendaAction[] }
  | {
      type: "jobSearch";
      id: "jobSearch";
      searchesLeft: number;
      hasOffers: boolean;
      actions: AgendaAction[];
    };

export type AgendaItemType = AgendaItem["type"];

/** The deadline at or under which work counts as urgent and rises above upgrades. */
export const AGENDA_URGENT_WEEKS = 1;

/**
 * Rank (lower first): warnings, urgent deadlines, rewards to claim, pending
 * upgrade, promotion ready, later deadlines, job search.
 */
const RANK = {
  warning: 0,
  urgent: 1,
  claim: 2,
  upgrade: 3,
  promotion: 4,
  deadline: 5,
  search: 6,
} as const;

interface Ranked {
  rank: number;
  /** Tie-break: fewer weeks left first. */
  weeks: number;
  item: AgendaItem;
}

function workActions(complete: boolean, canWork: boolean): AgendaAction[] {
  if (complete) return [{ kind: "claim", enabled: true }];
  return [
    { kind: "work", enabled: canWork },
    { kind: "crunch", enabled: canWork },
    { kind: "focus", enabled: canWork },
  ];
}

/**
 * What needs attention this week, most important first. Empty when nothing
 * does ("all caught up") or when no run is active.
 */
export function buildWeeklyAgenda(state: AgendaState): AgendaItem[] {
  if (state.runStatus !== "active") return [];
  const { player } = state;
  const ranked: Ranked[] = [];

  // Warnings: a zero-Focus or in-debt streak that ends the run if it continues.
  if (state.consecutiveZeroFocusWeeks > 0 || player.currentFocus <= 0) {
    ranked.push({
      rank: RANK.warning,
      weeks: 0,
      item: {
        type: "warning",
        id: "burnout",
        weeks: state.consecutiveZeroFocusWeeks,
        limit: BURNOUT_ZERO_FOCUS_LIMIT,
        actions: [],
      },
    });
  }
  if (state.consecutiveDebtWeeks > 0 || player.money < 0) {
    ranked.push({
      rank: RANK.warning,
      weeks: 0,
      item: {
        type: "warning",
        id: "debt",
        weeks: state.consecutiveDebtWeeks,
        limit: BANKRUPTCY_DEBT_WEEKS_LIMIT,
        actions: [],
      },
    });
  }

  // Deadlines: the Job Task.
  const { currentJob, currentJobTask: task } = state;
  if (currentJob && task) {
    const complete = task.currentProgress >= task.requiredProgress;
    const energyCost = getEffectiveWorkEnergyCost(player, task.costPerProgress);
    const weeksLeft = task.duration;
    ranked.push({
      rank: complete
        ? RANK.claim
        : weeksLeft <= AGENDA_URGENT_WEEKS
          ? RANK.urgent
          : RANK.deadline,
      weeks: weeksLeft,
      item: {
        type: "jobTask",
        id: "jobTask",
        name: task.name,
        nameKey: task.nameKey,
        weeksLeft,
        sessionsLeft: getTaskSessionsLeft(player, currentJob, task),
        progress: task.currentProgress,
        required: task.requiredProgress,
        percent: percentOf(task.currentProgress, task.requiredProgress),
        energyCost,
        complete,
        actions: workActions(complete, player.currentEnergy >= energyCost),
      },
    });
  }

  // Deadlines: the Course Final Project.
  const { currentCourse: course, currentCourseFinalProject: project } = state;
  if (course && project) {
    const complete = project.currentProgress >= project.requiredProgress;
    const energyCost = getEffectiveWorkEnergyCost(player, course.statImpact.energy);
    const weeksLeft = course.duration;
    ranked.push({
      rank: complete
        ? RANK.claim
        : weeksLeft <= AGENDA_URGENT_WEEKS
          ? RANK.urgent
          : RANK.deadline,
      weeks: weeksLeft,
      item: {
        type: "finalProject",
        id: "finalProject",
        name: project.title,
        nameKey: project.titleKey,
        weeksLeft,
        sessionsLeft: getFinalProjectSessionsLeft(player, course, project),
        progress: project.currentProgress,
        required: project.requiredProgress,
        percent: percentOf(project.currentProgress, project.requiredProgress),
        energyCost,
        complete,
        actions: workActions(complete, player.currentEnergy >= energyCost),
      },
    });
  }

  if (player.pendingUpgrades > 0) {
    ranked.push({
      rank: RANK.upgrade,
      weeks: 0,
      item: {
        type: "pendingUpgrade",
        id: "pendingUpgrade",
        count: player.pendingUpgrades,
        actions: [{ kind: "draft", enabled: true }],
      },
    });
  }

  if (currentJob) {
    const readiness = evaluatePromotionReadiness(state);
    if (readiness?.isEligible && readiness.cooldownWeeks <= 0) {
      ranked.push({
        rank: RANK.promotion,
        weeks: 0,
        item: {
          type: "promotionReady",
          id: "promotionReady",
          nextTitle: readiness.nextJob.title,
          actions: [{ kind: "request", enabled: true }],
        },
      });
    }
  } else {
    const searchesLeft = Math.max(0, player.maxJobSearchTries - state.currentJobSearchTries);
    const hasOffers = state.availableJobs.length > 0;
    ranked.push({
      rank: RANK.search,
      weeks: 0,
      item: {
        type: "jobSearch",
        id: "jobSearch",
        searchesLeft,
        hasOffers,
        actions:
          searchesLeft > 0
            ? [{ kind: "search", enabled: true }]
            : hasOffers
              ? [{ kind: "browse", enabled: true }]
              : [],
      },
    });
  }

  // Stable sort: rank, then fewer weeks left, then insertion order.
  return ranked
    .map((entry, index) => ({ entry, index }))
    .sort(
      (a, b) =>
        a.entry.rank - b.entry.rank ||
        a.entry.weeks - b.entry.weeks ||
        a.index - b.index,
    )
    .map(({ entry }) => entry.item);
}

function percentOf(progress: number, required: number): number {
  if (required <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round((progress / required) * 100)));
}
