import { emitFeedback } from "../feedback/feedbackBus";
import type { WeekRecap } from "../gameEngine/advanceWeek";
import { useGameStore } from "../store/useGameStore";
import type { GameState } from "../store/gameState";
import {
  WEEK_REPORT_COLLAPSE_MS,
  IDLE_WEEK_PRESENTATION,
  buildWeekFloaterEvents,
  buildWeekSequenceSchedule,
  fastWeekStage,
  isAdvanceBlocked,
  settledWeekStage,
  type WeekGateInput,
  type WeekSnapshot,
} from "./weekPresentation";

/**
 * The Advance Week sequence runner (GDD 05 · Week transition). It owns the
 * timers that step the presentation from `animating` to the card, chip or
 * modal, and it is the only place that calls the store's `advanceWeek` for
 * player input. The pure rules live in `weekPresentation.ts`.
 */

export type AdvanceOutcome = "advanced" | "skipped" | "blocked";

let timers: ReturnType<typeof setTimeout>[] = [];

function clearTimers(): void {
  for (const timer of timers) clearTimeout(timer);
  timers = [];
}

function later(ms: number, callback: () => void): void {
  timers.push(setTimeout(callback, ms));
}

/** A timer may fire after the recap it was made for has been replaced or dismissed. */
function isCurrentRecap(recap: WeekRecap): boolean {
  return useGameStore.getState().lastWeekRecap === recap;
}

export function readWeekGateInput(state: GameState): WeekGateInput {
  return {
    runActive: state.runStatus === "active",
    hasActiveScorecard: state.activeScorecard !== null,
    weekStage: state.weekPresentation.stage,
    hasPendingEvent: state.randomEvents.pendingEvent !== null,
    hasPendingConversionOffer: state.pendingConversionOffer !== null,
    isPerkDraftOpen:
      state.isPerkDraftModalOpen &&
      state.runStatus === "active" &&
      state.player.pendingUpgrades > 0,
  };
}

function snapshotOf(state: GameState): WeekSnapshot {
  return {
    week: state.currentWeek,
    money: state.player.money,
    energy: state.player.currentEnergy,
    focus: state.player.currentFocus,
  };
}

/** Lands the presentation on its end state for a recap (card, chip or modal). */
function settle(recap: WeekRecap, options: { instant: boolean }): void {
  const store = useGameStore.getState();
  store.setWeekPresentation({
    stage: settledWeekStage(recap.requiresModal),
    from: null,
    revealed: true,
    instant: options.instant,
  });
  const { collapseAfterSettleMs } = buildWeekSequenceSchedule(recap.requiresModal);
  if (collapseAfterSettleMs !== null) {
    later(collapseAfterSettleMs, () => collapseCard(recap));
  }
}

function collapseCard(recap: WeekRecap): void {
  if (!isCurrentRecap(recap)) return;
  if (useGameStore.getState().weekPresentation.stage !== "card") return;
  useGameStore.getState().setWeekPresentation({ stage: "chip" });
}

/**
 * The one entry point for Advance Week from the FAB and the keyboard.
 *
 * - During the sequence, any advance input skips it (no second week).
 * - `fast` (a 600 ms hold or Shift+Enter) advances with no animation.
 * - Otherwise the routine sequence plays and settles within 900 ms.
 */
export function runAdvanceWeek({ fast = false }: { fast?: boolean } = {}): AdvanceOutcome {
  const before = useGameStore.getState();
  if (before.weekPresentation.stage === "animating") {
    skipWeekSequence();
    return "skipped";
  }
  if (isAdvanceBlocked(readWeekGateInput(before))) return "blocked";

  clearTimers();
  if (fast) {
    // Jump the header to the new values with no tween (see Header).
    before.setWeekPresentation({ instant: true });
  } else {
    // Hold the old values on screen until the reveal, so nothing jumps early.
    before.setWeekPresentation({
      stage: "animating",
      from: snapshotOf(before),
      revealed: false,
      instant: false,
    });
  }

  const recap = before.advanceWeek();

  if (recap.blockedByPendingEvent || recap.blockedByRunEnd) {
    before.setWeekPresentation(IDLE_WEEK_PRESENTATION);
    return "blocked";
  }
  if (recap.careerOutcome) {
    // The run ended: the Career Scorecard takes over and the recap is gone.
    useGameStore.getState().setWeekPresentation(IDLE_WEEK_PRESENTATION);
    return "advanced";
  }

  if (fast) {
    useGameStore.getState().setWeekPresentation({
      stage: fastWeekStage(recap.requiresModal),
      from: null,
      revealed: true,
    });
    return "advanced";
  }

  const schedule = buildWeekSequenceSchedule(recap.requiresModal);
  later(schedule.revealAtMs, () => {
    if (!isCurrentRecap(recap)) return;
    useGameStore.getState().setWeekPresentation({ revealed: true });
    emitFeedback(buildWeekFloaterEvents(recap));
  });
  later(schedule.settleAtMs, () => {
    if (!isCurrentRecap(recap)) return;
    settle(recap, { instant: false });
  });
  return "advanced";
}

/** A tap or key during the sequence jumps to the end state with no more animation. */
export function skipWeekSequence(): boolean {
  const store = useGameStore.getState();
  const recap = store.lastWeekRecap;
  if (store.weekPresentation.stage !== "animating" || !recap) return false;
  clearTimers();
  settle(recap, { instant: true });
  return true;
}

/** Re-opens a collapsed routine report as the card, which collapses again later. */
export function expandWeekReport(): void {
  const store = useGameStore.getState();
  const recap = store.lastWeekRecap;
  if (store.weekPresentation.stage !== "chip" || !recap || recap.requiresModal) return;
  clearTimers();
  store.setWeekPresentation({ stage: "card" });
  later(WEEK_REPORT_COLLAPSE_MS, () => collapseCard(recap));
}

/** Closes the recap (card, chip or warning) and cancels any pending timers. */
export function dismissWeekRecap(): void {
  clearTimers();
  useGameStore.getState().dismissWeekRecap();
}
