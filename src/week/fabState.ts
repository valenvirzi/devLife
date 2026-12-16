import type { WeekGateInput } from "./weekPresentation";

/**
 * Pure rules for the Advance Week FAB (GDD 06 · Header & navigation, GDD 01 ·
 * Unspent-Energy nudge). The component maps the result to markup; no React here.
 */

/** Energy at or above this share of max, with unfinished work, shows the badge. */
export const UNSPENT_ENERGY_SHARE = 0.5;

/** Why the FAB refuses to advance. Each one has a line of copy and an aria description. */
export type FabBlockReason =
  | "runEnded"
  | "scorecard"
  | "weekWarning"
  | "randomEvent"
  | "conversionOffer"
  | "perkDraft";

export type FabState =
  /** A week is being advanced (the sequence is playing). A tap skips it. */
  | { kind: "advancing" }
  /** The FAB cannot advance, and `reason` says what to clear first. */
  | { kind: "disabled"; reason: FabBlockReason }
  /** Energy is still unspent while work is open. The count is shown on the FAB. */
  | { kind: "badge"; unspentEnergy: number }
  | { kind: "idle" };

export interface FabStateInput {
  gate: WeekGateInput;
  /** The week sequence is playing (`weekPresentation.stage === "animating"`). */
  advancing: boolean;
  currentEnergy: number;
  energyMax: number;
  /** An incomplete Job Task or Final Project is in progress. */
  hasIncompleteWork: boolean;
}

/**
 * The first reason the FAB is blocked, in the order a player should clear them:
 * the run, then the scorecard, the warning, the event, the offer and the draft.
 * Null when the FAB can advance. Agrees with `isAdvanceBlocked`.
 */
export function getFabBlockReason(gate: WeekGateInput): FabBlockReason | null {
  if (!gate.runActive) return "runEnded";
  if (gate.hasActiveScorecard) return "scorecard";
  if (gate.weekStage === "modal") return "weekWarning";
  if (gate.hasPendingEvent) return "randomEvent";
  if (gate.hasPendingConversionOffer) return "conversionOffer";
  if (gate.isPerkDraftOpen) return "perkDraft";
  return null;
}

/** A Job Task or Final Project that still needs progress. Null means none is open. */
export function isWorkOpen(
  work: { currentProgress: number; requiredProgress: number } | null | undefined,
): boolean {
  return work != null && work.currentProgress < work.requiredProgress;
}

/**
 * The unspent-Energy count for the badge, or null when there is no badge.
 * Energy must be at least half of max, and there must be unfinished work.
 */
export function getUnspentEnergy(
  currentEnergy: number,
  energyMax: number,
  hasIncompleteWork: boolean,
): number | null {
  if (!hasIncompleteWork || energyMax <= 0) return null;
  if (currentEnergy < energyMax * UNSPENT_ENERGY_SHARE) return null;
  return currentEnergy;
}

/**
 * The visual state of the FAB. A block wins over everything else, so a disabled
 * FAB never shows a badge. An advancing FAB is never blocked (a tap skips).
 */
export function getFabState(input: FabStateInput): FabState {
  const reason = getFabBlockReason(input.gate);
  if (reason !== null) return { kind: "disabled", reason };
  if (input.advancing) return { kind: "advancing" };
  const unspentEnergy = getUnspentEnergy(
    input.currentEnergy,
    input.energyMax,
    input.hasIncompleteWork,
  );
  if (unspentEnergy !== null) return { kind: "badge", unspentEnergy };
  return { kind: "idle" };
}

/** Whether a FAB state refuses presses. Kept beside `getFabState` so both agree. */
export function isFabDisabled(state: FabState): boolean {
  return state.kind === "disabled";
}
