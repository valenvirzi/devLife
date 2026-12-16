import type { CareerRunState } from "./initialRun";
import type { OnboardingState } from "./interfaces/Persistence";
import { evaluatePromotionReadiness } from "./jobEngine";

/**
 * Pure onboarding engine (GDD 06 · Onboarding). No React, no store: the coach
 * mark layer asks `nextOnboardingStep` what to show and persists the answer in
 * the v2 `onboarding` slot (`completedSteps`, `dismissedHints`, `skipped`).
 */

export type OnboardingStepId =
  | "welcome"
  | "searchJobs"
  | "applyJob"
  | "workTask"
  | "advanceWeek"
  | "focusDecompress"
  | "levelUp"
  | "randomEvent"
  | "courses";

export type OnboardingHintId =
  | "burnout"
  | "debt"
  | "missedDeadline"
  | "promotionReady"
  | "focusedSession"
  | "unspentEnergy";

/** The GDD sequence, in the order the player meets it. */
export const ONBOARDING_STEPS: readonly OnboardingStepId[] = [
  "welcome",
  "searchJobs",
  "applyJob",
  "workTask",
  "advanceWeek",
  "focusDecompress",
  "levelUp",
  "randomEvent",
  "courses",
];

/** Steps every new player walks in order; the rest wait for their trigger. */
export const CORE_ONBOARDING_STEPS: readonly OnboardingStepId[] = [
  "welcome",
  "searchJobs",
  "applyJob",
  "workTask",
  "advanceWeek",
];

export const ONBOARDING_HINTS: readonly OnboardingHintId[] = [
  "burnout",
  "debt",
  "missedDeadline",
  "promotionReady",
  "focusedSession",
  "unspentEnergy",
];

/** First Focus below this share of max (GDD 06: "first time Focus < 60"). */
export const FOCUS_STEP_THRESHOLD = 60;

export type OnboardingInput = Pick<
  CareerRunState,
  | "runStatus"
  | "player"
  | "currentWeek"
  | "currentJob"
  | "currentJobTask"
  | "currentJobMissedTasks"
  | "availableJobs"
  | "currentJobSearchTries"
  | "totalTasksCompleted"
  | "randomEvents"
  | "consecutiveZeroFocusWeeks"
  | "consecutiveDebtWeeks"
  | "minigameStats"
  | "stats"
  | "currentCourse"
> &
  Partial<
    Pick<CareerRunState, "promotionCooldownWeeks" | "currentCourseFinalProject">
  >;

export type OnboardingPrompt =
  | { kind: "step"; id: OnboardingStepId }
  | { kind: "hint"; id: OnboardingHintId };

/** Steps whose action the state already shows as done (no click needed). */
function isStepDone(
  id: OnboardingStepId,
  state: OnboardingInput,
): boolean {
  switch (id) {
    case "welcome":
      // An explicit acknowledgement completes it; a run already underway needs none.
      return state.currentWeek > 0 || state.currentJob !== null;
    case "searchJobs":
      return (
        state.currentJob !== null ||
        state.availableJobs.length > 0 ||
        state.currentJobSearchTries > 0
      );
    case "applyJob":
      return state.currentJob !== null;
    case "workTask":
      return (
        state.totalTasksCompleted > 0 ||
        (state.currentJobTask?.currentProgress ?? 0) > 0
      );
    case "advanceWeek":
      return state.currentWeek > 0;
    case "focusDecompress":
      return (state.stats.decompressCount ?? 0) > 0;
    case "levelUp":
      return state.player.level > 1 && state.player.pendingUpgrades === 0;
    case "randomEvent":
      return (
        state.randomEvents.recentEventIds.length > 0 &&
        state.randomEvents.pendingEvent === null
      );
    case "courses":
      return state.currentCourse !== null;
  }
}

/** Conditional steps only show once their trigger is live. */
function isStepTriggered(
  id: OnboardingStepId,
  state: OnboardingInput,
): boolean {
  switch (id) {
    case "focusDecompress":
      return state.player.currentFocus < FOCUS_STEP_THRESHOLD;
    case "levelUp":
      return state.player.pendingUpgrades > 0;
    case "randomEvent":
      // A pending event is a blocking modal; the step explains it afterwards.
      return state.randomEvents.recentEventIds.length > 0;
    default:
      return true;
  }
}

function isHintTriggered(
  id: OnboardingHintId,
  state: OnboardingInput,
): boolean {
  switch (id) {
    case "burnout":
      return (
        state.consecutiveZeroFocusWeeks > 0 || state.player.currentFocus <= 0
      );
    case "debt":
      return state.consecutiveDebtWeeks > 0 || state.player.money < 0;
    case "missedDeadline":
      return state.currentJobMissedTasks > 0;
    case "promotionReady": {
      if (!state.currentJob) return false;
      const readiness = evaluatePromotionReadiness(state as CareerRunState);
      return Boolean(readiness?.isEligible && readiness.cooldownWeeks <= 0);
    }
    case "focusedSession":
      return state.minigameStats.rounds > 0;
    case "unspentEnergy": {
      if (state.player.energyMax <= 0) return false;
      if (state.player.currentEnergy < state.player.energyMax * 0.5) {
        return false;
      }
      const hasOpenTask =
        state.currentJobTask !== null &&
        state.currentJobTask.currentProgress <
          state.currentJobTask.requiredProgress;
      const hasOpenProject =
        state.currentCourseFinalProject != null &&
        state.currentCourseFinalProject.currentProgress <
          state.currentCourseFinalProject.requiredProgress;
      return hasOpenTask || hasOpenProject;
    }
  }
}

/** Steps (in `ONBOARDING_STEPS` order) the state shows as done but are not stored yet. */
export function getAutoCompletedSteps(
  state: OnboardingInput,
  onboarding: OnboardingState,
): OnboardingStepId[] {
  return ONBOARDING_STEPS.filter(
    (id) =>
      id !== "welcome" &&
      !onboarding.completedSteps.includes(id) &&
      isStepDone(id, state),
  );
}

/** True once the player finished the core sequence (hints may fire from here). */
export function isCoreSequenceDone(onboarding: OnboardingState): boolean {
  return CORE_ONBOARDING_STEPS.every((id) =>
    onboarding.completedSteps.includes(id),
  );
}

/**
 * What the coach mark layer should show right now, or null for nothing.
 *
 * - Skipped or no active run: nothing.
 * - The first unfinished step in sequence order. A step the state already shows
 *   as done is passed over (the store then records it via `getAutoCompletedSteps`).
 * - Conditional steps (Focus, level-up, event) are passed over until triggered
 *   and are never blocked on.
 * - Once the core sequence is done, the first once-only hint whose trigger is
 *   live and that was not dismissed, then the remaining conditional steps.
 */
export function nextOnboardingStep(
  state: OnboardingInput,
  onboarding: OnboardingState,
): OnboardingPrompt | null {
  if (onboarding.skipped) return null;
  if (state.runStatus !== "active") return null;

  const open = (id: OnboardingStepId) =>
    !onboarding.completedSteps.includes(id) &&
    !isStepDone(id, state) &&
    isStepTriggered(id, state);

  for (const id of CORE_ONBOARDING_STEPS) {
    if (open(id)) return { kind: "step", id };
  }

  for (const id of ONBOARDING_HINTS) {
    if (onboarding.dismissedHints.includes(id)) continue;
    if (isHintTriggered(id, state)) return { kind: "hint", id };
  }

  for (const id of ONBOARDING_STEPS) {
    if (CORE_ONBOARDING_STEPS.includes(id)) continue;
    if (open(id)) return { kind: "step", id };
  }
  return null;
}

/** Onboarding with `id` recorded as done (idempotent). */
export function completeOnboardingStep(
  onboarding: OnboardingState,
  id: OnboardingStepId,
): OnboardingState {
  if (onboarding.completedSteps.includes(id)) return onboarding;
  return {
    ...onboarding,
    completedSteps: [...onboarding.completedSteps, id],
  };
}

/** Onboarding with the hint recorded as shown (idempotent). */
export function dismissOnboardingHint(
  onboarding: OnboardingState,
  id: OnboardingHintId,
): OnboardingState {
  if (onboarding.dismissedHints.includes(id)) return onboarding;
  return {
    ...onboarding,
    dismissedHints: [...onboarding.dismissedHints, id],
  };
}

/** Skip-all: no coach marks and no hints until Replay. */
export function skipOnboarding(onboarding: OnboardingState): OnboardingState {
  return { ...onboarding, skipped: true };
}

/** Replay: the sequence and the hints start over. */
export function replayOnboarding(): OnboardingState {
  return { completedSteps: [], dismissedHints: [], skipped: false };
}
