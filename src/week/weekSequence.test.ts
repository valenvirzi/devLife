import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The game store persists to localStorage; Node tests have none, so stub it
// before the store module loads.
vi.hoisted(() => {
  const cells = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return cells.size;
    },
    clear: () => cells.clear(),
    getItem: (key) => cells.get(key) ?? null,
    key: (index) => Array.from(cells.keys())[index] ?? null,
    removeItem: (key) => void cells.delete(key),
    setItem: (key, value) => void cells.set(key, String(value)),
  };
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
});
import { subscribeFeedback } from "../feedback/feedbackBus";
import type { FeedbackEvent } from "../feedback/feedbackEvents";
import { createInitialRunState } from "../gameEngine/initialRun";
import { useGameStore } from "../store/useGameStore";
import { IDLE_WEEK_PRESENTATION } from "./weekPresentation";
import {
  dismissWeekRecap,
  expandWeekReport,
  runAdvanceWeek,
  skipWeekSequence,
} from "./weekSequence";

/** A fresh, active run with no decisions pending, so each test starts clean. */
function startActiveRun(overrides: { money?: number } = {}): void {
  const run = createInitialRunState({ startImmediately: true });
  useGameStore.setState({
    ...run,
    lastWeekRecap: null,
    weekPresentation: IDLE_WEEK_PRESENTATION,
    isPerkDraftModalOpen: false,
    player: {
      ...run.player,
      money: overrides.money ?? 1000,
      currentEnergy: run.player.energyMax,
      currentFocus: run.player.focusMax,
    },
  });
}

/** Week and money floaters only: the store also emits its own weekAdvanced event. */
const floaterEvents = (events: FeedbackEvent[]) => events.filter((event) => event.type !== "weekAdvanced");

const week = () => useGameStore.getState().currentWeek;
const presentation = () => useGameStore.getState().weekPresentation;

describe("Advance Week sequence", () => {
  let feedback: FeedbackEvent[];
  let unsubscribe: () => void;

  beforeEach(() => {
    vi.useFakeTimers();
    // Keep random events and job churn out of the presentation under test.
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    feedback = [];
    unsubscribe = subscribeFeedback((event) => feedback.push(event));
    startActiveRun();
  });

  afterEach(() => {
    unsubscribe();
    dismissWeekRecap();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("holds the old values during the animation, then reveals and settles a routine week into the card", () => {
    const startWeek = week();
    const startMoney = useGameStore.getState().player.money;

    expect(runAdvanceWeek()).toBe("advanced");
    expect(week()).toBe(startWeek + 1);
    expect(presentation()).toMatchObject({
      stage: "animating",
      revealed: false,
      from: { week: startWeek, money: startMoney },
    });

    vi.advanceTimersByTime(149);
    expect(presentation().revealed).toBe(false);
    expect(floaterEvents(feedback)).toEqual([]);

    vi.advanceTimersByTime(1);
    expect(presentation().revealed).toBe(true);
    expect(floaterEvents(feedback).some((event) => event.type === "moneyDelta")).toBe(true);

    vi.advanceTimersByTime(750);
    expect(presentation()).toMatchObject({ stage: "card", from: null });
  });

  it("collapses a routine report to a chip four seconds after it settles", () => {
    runAdvanceWeek();
    vi.advanceTimersByTime(900);
    expect(presentation().stage).toBe("card");

    vi.advanceTimersByTime(3999);
    expect(presentation().stage).toBe("card");

    vi.advanceTimersByTime(1);
    expect(presentation().stage).toBe("chip");
  });

  it("skips the sequence on a second tap, so one tap is never two weeks", () => {
    const startWeek = week();
    runAdvanceWeek();
    expect(runAdvanceWeek()).toBe("skipped");

    expect(week()).toBe(startWeek + 1);
    expect(presentation()).toMatchObject({ stage: "card", revealed: true, instant: true });
    expect(vi.getTimerCount()).toBeGreaterThan(0);
  });

  it("skip lands on the end state at once and keeps the floaters that already played", () => {
    runAdvanceWeek();
    vi.advanceTimersByTime(150);
    const floatersBeforeSkip = floaterEvents(feedback).length;

    expect(skipWeekSequence()).toBe(true);
    expect(presentation().stage).toBe("card");
    expect(floaterEvents(feedback).length).toBe(floatersBeforeSkip);
    // The skipped sequence no longer runs its own timers.
    vi.advanceTimersByTime(900);
    expect(presentation().stage).toBe("card");
  });

  it("fast advance (hold or Shift+Enter) has no animation: the chip appears at once and no timers run", () => {
    const startWeek = week();
    expect(runAdvanceWeek({ fast: true })).toBe("advanced");

    expect(week()).toBe(startWeek + 1);
    expect(presentation()).toMatchObject({ stage: "chip", revealed: true, instant: true });
    expect(floaterEvents(feedback)).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("re-opens a collapsed chip as the card, which collapses again", () => {
    runAdvanceWeek({ fast: true });
    expandWeekReport();
    expect(presentation().stage).toBe("card");

    vi.advanceTimersByTime(4000);
    expect(presentation().stage).toBe("chip");
  });

  it("lands a warning week on the blocking modal, and never collapses it", () => {
    useGameStore.setState({
      player: { ...useGameStore.getState().player, money: -100 },
    });

    runAdvanceWeek();
    vi.advanceTimersByTime(900);
    expect(useGameStore.getState().lastWeekRecap?.requiresModal).toBe(true);
    expect(presentation().stage).toBe("modal");

    vi.advanceTimersByTime(10_000);
    expect(presentation().stage).toBe("modal");
  });

  it("does not advance a second time while a warning modal is open", () => {
    useGameStore.setState({
      player: { ...useGameStore.getState().player, money: -100 },
    });
    runAdvanceWeek();
    vi.advanceTimersByTime(900);
    const weekAtModal = week();

    expect(runAdvanceWeek()).toBe("blocked");
    expect(runAdvanceWeek({ fast: true })).toBe("blocked");
    expect(week()).toBe(weekAtModal);
  });

  it("dismissing the recap clears the presentation and any pending timers", () => {
    runAdvanceWeek();
    dismissWeekRecap();

    expect(presentation()).toEqual(IDLE_WEEK_PRESENTATION);
    expect(useGameStore.getState().lastWeekRecap).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
