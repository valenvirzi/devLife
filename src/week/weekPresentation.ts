import type { FeedbackEvent } from "../feedback/feedbackEvents";
import type { WeekRecap } from "../gameEngine/advanceWeek";

/**
 * Pure rules for the Advance Week presentation (GDD 05 · Week transition).
 * No React, no store, no timers: the sequence runner in `weekSequence.ts` and
 * the components read these, so the timing and ordering rules stay testable.
 */

/** Where the week presentation is. `animating` is the ≤ 900 ms sequence. */
export type WeekStage =
  /** Nothing on screen: no recap, or the recap was dismissed. */
  | "idle"
  /** The sequence plays. Tapping skips it to the end state. */
  | "animating"
  /** Routine week: the compact report card is open (non-blocking). */
  | "card"
  /** Routine week: the report collapsed into a tappable chip (non-blocking). */
  | "chip"
  /** Warning week: the blocking warning modal is open. */
  | "modal";

/** The header values as they were before the advance, shown until the reveal. */
export interface WeekSnapshot {
  week: number;
  money: number;
  energy: number;
  focus: number;
}

export interface WeekPresentation {
  stage: WeekStage;
  /** Values to keep showing during `animating`, before the reveal. */
  from: WeekSnapshot | null;
  /** True once the header has switched to the new values. */
  revealed: boolean;
  /**
   * Set by a fast advance (or a skip) so the header jumps to the new values
   * without tweening. The header clears it after it has rendered.
   */
  instant: boolean;
}

export const IDLE_WEEK_PRESENTATION: WeekPresentation = {
  stage: "idle",
  from: null,
  revealed: false,
  instant: false,
};

/** Spin done, header flips, bars tween, floaters start (GDD: 0–150 ms, then flip). */
export const WEEK_SEQUENCE_REVEAL_MS = 150;
/** Routine ≤ 900 ms: the card (or the warning modal) appears at this point. */
export const WEEK_SEQUENCE_SETTLE_MS = 900;
/** The routine report card auto-collapses to a chip this long after it settles. */
export const WEEK_REPORT_COLLAPSE_MS = 4000;
/** Holding the FAB this long fast-advances with no animation (GDD 05). */
export const FAST_ADVANCE_HOLD_MS = 600;

export interface WeekSequenceSchedule {
  revealAtMs: number;
  settleAtMs: number;
  /** Delay after settle before the card collapses. `null` when nothing collapses. */
  collapseAfterSettleMs: number | null;
}

/** Warning weeks block, so they never collapse. Routine weeks collapse to a chip. */
export function buildWeekSequenceSchedule(
  requiresModal: boolean,
): WeekSequenceSchedule {
  return {
    revealAtMs: WEEK_SEQUENCE_REVEAL_MS,
    settleAtMs: WEEK_SEQUENCE_SETTLE_MS,
    collapseAfterSettleMs: requiresModal ? null : WEEK_REPORT_COLLAPSE_MS,
  };
}

/** The stage the sequence lands on: a warning modal or the routine card. */
export function settledWeekStage(requiresModal: boolean): "modal" | "card" {
  return requiresModal ? "modal" : "card";
}

/** The stage a fast advance lands on: no card animation, just the end state. */
export function fastWeekStage(requiresModal: boolean): "modal" | "chip" {
  return requiresModal ? "modal" : "chip";
}

/** True while the routine report is still on screen and not yet a chip. */
export function isWeekRecapBusy(stage: WeekStage): boolean {
  return stage === "animating" || stage === "card";
}

/**
 * The money, energy and focus floaters for a week. They are emitted at the
 * reveal, so the feedback layer places them where the numbers live. The
 * notification layer ignores these events, so no pills appear.
 */
export function buildWeekFloaterEvents(
  recap: Pick<
    WeekRecap,
    "salary" | "sideHustleIncome" | "totalExpenses" | "energyDelta" | "focusDelta"
  >,
): FeedbackEvent[] {
  const events: FeedbackEvent[] = [];
  const income = recap.salary + (recap.sideHustleIncome ?? 0);
  if (income > 0) {
    events.push({ type: "moneyDelta", amount: income });
  }
  if (recap.totalExpenses > 0) {
    events.push({ type: "moneyDelta", amount: -recap.totalExpenses });
  }
  if (recap.energyDelta !== 0) {
    events.push({ type: "statDelta", stat: "energy", amount: recap.energyDelta });
  }
  if (recap.focusDelta !== 0) {
    events.push({ type: "statDelta", stat: "focus", amount: recap.focusDelta });
  }
  return events;
}

/** The one blocking decision on screen at a time. Null means none. */
export type BlockingModal =
  | "scorecard"
  | "weekWarning"
  | "randomEvent"
  | "conversionOffer"
  | "perkDraft";

export interface WeekGateInput {
  runActive: boolean;
  hasActiveScorecard: boolean;
  weekStage: WeekStage;
  hasPendingEvent: boolean;
  hasPendingConversionOffer: boolean;
  /** Open and usable: the run is active and an upgrade is pending. */
  isPerkDraftOpen: boolean;
}

/**
 * Picks the one blocking modal that may show, so two never stack.
 *
 * Order: Career Scorecard (run over) → week warning (read what just happened)
 * → Random Event → Conversion Offer → Perk Draft. A routine week's report is
 * not blocking, but the Random Event and Conversion Offer wait until it has
 * settled (GDD: the event deals in after the recap). The Perk Draft is user
 * opened, so it is not held back by the report.
 */
export function getActiveBlockingModal(input: WeekGateInput): BlockingModal | null {
  if (input.hasActiveScorecard) return "scorecard";
  if (input.weekStage === "modal") return "weekWarning";
  const recapBusy = isWeekRecapBusy(input.weekStage);
  if (!recapBusy && input.hasPendingEvent) return "randomEvent";
  if (!recapBusy && input.hasPendingConversionOffer) return "conversionOffer";
  if (input.isPerkDraftOpen) return "perkDraft";
  return null;
}

/**
 * Whether the FAB may advance (or fast advance). A tap during the sequence is
 * a skip, so `animating` is not blocked. Anything that holds a decision blocks.
 */
export function isAdvanceBlocked(input: WeekGateInput): boolean {
  return (
    !input.runActive ||
    input.hasActiveScorecard ||
    input.weekStage === "modal" ||
    input.hasPendingEvent ||
    input.hasPendingConversionOffer ||
    input.isPerkDraftOpen
  );
}

export interface CashWaterfallStep {
  key: "income" | "expenses" | "upkeep" | "net";
  kind: "up" | "down" | "total";
  /** The size of this step, unsigned. */
  amount: number;
  /** Running balance before and after this step, relative to the week start. */
  from: number;
  to: number;
}

export interface CashWaterfall {
  steps: CashWaterfallStep[];
  /** Lowest and highest running value, including zero, for scaling bars. */
  min: number;
  max: number;
}

/**
 * The cash waterfall in the warning modal: income climbs, expenses and upkeep
 * fall, and the net is the closing total. Values are relative to zero, so a
 * week that ends in debt drops below the axis.
 */
export function buildCashWaterfall(
  recap: Pick<
    WeekRecap,
    "salary" | "sideHustleIncome" | "baseExpenses" | "weeklyUpkeep"
  >,
): CashWaterfall {
  const steps: CashWaterfallStep[] = [];
  let running = 0;

  const income = recap.salary + (recap.sideHustleIncome ?? 0);
  if (income > 0) {
    steps.push({ key: "income", kind: "up", amount: income, from: 0, to: income });
    running = income;
  }
  if (recap.baseExpenses > 0) {
    steps.push({
      key: "expenses",
      kind: "down",
      amount: recap.baseExpenses,
      from: running,
      to: running - recap.baseExpenses,
    });
    running -= recap.baseExpenses;
  }
  if (recap.weeklyUpkeep > 0) {
    steps.push({
      key: "upkeep",
      kind: "down",
      amount: recap.weeklyUpkeep,
      from: running,
      to: running - recap.weeklyUpkeep,
    });
    running -= recap.weeklyUpkeep;
  }
  steps.push({ key: "net", kind: "total", amount: Math.abs(running), from: 0, to: running });

  const values = [0, ...steps.flatMap((step) => [step.from, step.to])];
  return { steps, min: Math.min(...values), max: Math.max(...values) };
}

/** Where a waterfall bar starts and how wide it is, as percentages of the track. */
export function positionWaterfallStep(
  step: CashWaterfallStep,
  min: number,
  max: number,
): { leftPct: number; widthPct: number } {
  const span = max - min || 1;
  return {
    leftPct: ((Math.min(step.from, step.to) - min) / span) * 100,
    widthPct: (Math.abs(step.to - step.from) / span) * 100,
  };
}
