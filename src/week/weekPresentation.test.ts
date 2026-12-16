import { describe, expect, it } from "vitest";
import type { WeekRecap } from "../gameEngine/advanceWeek";
import {
  FAST_ADVANCE_HOLD_MS,
  WEEK_REPORT_COLLAPSE_MS,
  WEEK_SEQUENCE_REVEAL_MS,
  WEEK_SEQUENCE_SETTLE_MS,
  buildCashWaterfall,
  buildWeekFloaterEvents,
  buildWeekSequenceSchedule,
  fastWeekStage,
  getActiveBlockingModal,
  isAdvanceBlocked,
  isWeekRecapBusy,
  positionWaterfallStep,
  settledWeekStage,
  type WeekGateInput,
} from "./weekPresentation";

const OPEN: WeekGateInput = {
  runActive: true,
  hasActiveScorecard: false,
  weekStage: "idle",
  hasPendingEvent: false,
  hasPendingConversionOffer: false,
  isPerkDraftOpen: false,
};

const withGate = (patch: Partial<WeekGateInput>): WeekGateInput => ({
  ...OPEN,
  ...patch,
});

function recap(patch: Partial<WeekRecap> = {}): WeekRecap {
  return {
    week: 5,
    salary: 0,
    baseExpenses: 0,
    weeklyUpkeep: 0,
    totalExpenses: 0,
    netCashChange: 0,
    energyDelta: 0,
    focusDelta: 0,
    jobFocusStress: 0,
    expiredOffersCount: 0,
    alerts: [],
    requiresModal: false,
    skillsGained: {},
    ...patch,
  };
}

describe("week sequence timing", () => {
  it("keeps a routine week's sequence within 900 ms and reveals before it settles", () => {
    const schedule = buildWeekSequenceSchedule(false);
    expect(WEEK_SEQUENCE_SETTLE_MS).toBeLessThanOrEqual(900);
    expect(schedule.revealAtMs).toBe(WEEK_SEQUENCE_REVEAL_MS);
    expect(schedule.revealAtMs).toBeLessThan(schedule.settleAtMs);
    expect(schedule.settleAtMs).toBe(WEEK_SEQUENCE_SETTLE_MS);
  });

  it("auto-collapses a routine report after 4 s, but never collapses a warning", () => {
    expect(buildWeekSequenceSchedule(false).collapseAfterSettleMs).toBe(
      WEEK_REPORT_COLLAPSE_MS,
    );
    expect(WEEK_REPORT_COLLAPSE_MS).toBe(4000);
    expect(buildWeekSequenceSchedule(true).collapseAfterSettleMs).toBeNull();
  });

  it("lands warnings on the modal and routine weeks on the card", () => {
    expect(settledWeekStage(true)).toBe("modal");
    expect(settledWeekStage(false)).toBe("card");
  });

  it("fast advance lands with no card animation: a chip, or the warning modal", () => {
    expect(fastWeekStage(false)).toBe("chip");
    expect(fastWeekStage(true)).toBe("modal");
  });

  it("holds the FAB for 600 ms to fast advance", () => {
    expect(FAST_ADVANCE_HOLD_MS).toBe(600);
  });

  it("counts only the animating and card stages as busy", () => {
    expect(isWeekRecapBusy("animating")).toBe(true);
    expect(isWeekRecapBusy("card")).toBe(true);
    expect(isWeekRecapBusy("chip")).toBe(false);
    expect(isWeekRecapBusy("modal")).toBe(false);
    expect(isWeekRecapBusy("idle")).toBe(false);
  });
});

describe("buildWeekFloaterEvents", () => {
  it("floats salary, expenses and the energy and focus recovery", () => {
    expect(
      buildWeekFloaterEvents(
        recap({
          salary: 800,
          totalExpenses: 220,
          energyDelta: 12,
          focusDelta: -3,
        }),
      ),
    ).toEqual([
      { type: "moneyDelta", amount: 800 },
      { type: "moneyDelta", amount: -220 },
      { type: "statDelta", stat: "energy", amount: 12 },
      { type: "statDelta", stat: "focus", amount: -3 },
    ]);
  });

  it("counts side hustle income as salary and skips zero deltas", () => {
    expect(
      buildWeekFloaterEvents(
        recap({ salary: 0, sideHustleIncome: 50, totalExpenses: 0 }),
      ),
    ).toEqual([{ type: "moneyDelta", amount: 50 }]);
    expect(buildWeekFloaterEvents(recap())).toEqual([]);
  });
});

describe("getActiveBlockingModal", () => {
  it("shows nothing when no decision is pending", () => {
    expect(getActiveBlockingModal(OPEN)).toBeNull();
  });

  it("puts the Career Scorecard above everything", () => {
    expect(
      getActiveBlockingModal(
        withGate({
          hasActiveScorecard: true,
          weekStage: "modal",
          hasPendingEvent: true,
          hasPendingConversionOffer: true,
          isPerkDraftOpen: true,
        }),
      ),
    ).toBe("scorecard");
  });

  it("shows the week warning before a Random Event, so the recap is read first", () => {
    expect(
      getActiveBlockingModal(withGate({ weekStage: "modal", hasPendingEvent: true })),
    ).toBe("weekWarning");
  });

  it("holds a Random Event until the routine report has settled", () => {
    expect(
      getActiveBlockingModal(withGate({ weekStage: "animating", hasPendingEvent: true })),
    ).toBeNull();
    expect(
      getActiveBlockingModal(withGate({ weekStage: "card", hasPendingEvent: true })),
    ).toBeNull();
    expect(
      getActiveBlockingModal(withGate({ weekStage: "chip", hasPendingEvent: true })),
    ).toBe("randomEvent");
    expect(
      getActiveBlockingModal(withGate({ weekStage: "idle", hasPendingEvent: true })),
    ).toBe("randomEvent");
  });

  it("holds a Conversion Offer behind a Random Event and the recap", () => {
    expect(
      getActiveBlockingModal(
        withGate({ hasPendingConversionOffer: true, hasPendingEvent: true }),
      ),
    ).toBe("randomEvent");
    expect(
      getActiveBlockingModal(withGate({ hasPendingConversionOffer: true, weekStage: "card" })),
    ).toBeNull();
    expect(
      getActiveBlockingModal(withGate({ hasPendingConversionOffer: true })),
    ).toBe("conversionOffer");
  });

  it("does not hold the Perk Draft back for a routine report the user opened", () => {
    expect(
      getActiveBlockingModal(withGate({ isPerkDraftOpen: true, weekStage: "card" })),
    ).toBe("perkDraft");
  });

  it("never shows two blocking modals at once", () => {
    const cases: WeekGateInput[] = [];
    for (const weekStage of ["idle", "animating", "card", "chip", "modal"] as const) {
      for (const hasPendingEvent of [false, true]) {
        for (const hasPendingConversionOffer of [false, true]) {
          for (const isPerkDraftOpen of [false, true]) {
            cases.push(
              withGate({ weekStage, hasPendingEvent, hasPendingConversionOffer, isPerkDraftOpen }),
            );
          }
        }
      }
    }
    for (const input of cases) {
      const result = getActiveBlockingModal(input);
      // A warning or an event is never shown over a busy routine report.
      if (result === "randomEvent" || result === "conversionOffer") {
        expect(isWeekRecapBusy(input.weekStage)).toBe(false);
      }
      // A warning is only ever the modal stage's answer.
      if (result === "weekWarning") {
        expect(input.weekStage).toBe("modal");
      }
      // Nothing is shown while the run is idle with nothing pending.
      if (!input.hasPendingEvent && !input.hasPendingConversionOffer && !input.isPerkDraftOpen && input.weekStage !== "modal") {
        expect(result).toBeNull();
      }
    }
  });
});

describe("isAdvanceBlocked", () => {
  it("allows an advance on an open board", () => {
    expect(isAdvanceBlocked(OPEN)).toBe(false);
  });

  it("blocks when the run is not active, a scorecard is up, or a decision is pending", () => {
    expect(isAdvanceBlocked(withGate({ runActive: false }))).toBe(true);
    expect(isAdvanceBlocked(withGate({ hasActiveScorecard: true }))).toBe(true);
    expect(isAdvanceBlocked(withGate({ hasPendingEvent: true }))).toBe(true);
    expect(isAdvanceBlocked(withGate({ hasPendingConversionOffer: true }))).toBe(true);
    expect(isAdvanceBlocked(withGate({ isPerkDraftOpen: true }))).toBe(true);
  });

  it("blocks while a warning modal is open, but not while the sequence animates (a tap skips it)", () => {
    expect(isAdvanceBlocked(withGate({ weekStage: "modal" }))).toBe(true);
    expect(isAdvanceBlocked(withGate({ weekStage: "animating" }))).toBe(false);
    expect(isAdvanceBlocked(withGate({ weekStage: "card" }))).toBe(false);
    expect(isAdvanceBlocked(withGate({ weekStage: "chip" }))).toBe(false);
  });
});

describe("buildCashWaterfall", () => {
  it("climbs with income, falls with expenses and upkeep, and closes on the net", () => {
    const waterfall = buildCashWaterfall({
      salary: 800,
      baseExpenses: 300,
      weeklyUpkeep: 100,
    });
    expect(waterfall.steps).toEqual([
      { key: "income", kind: "up", amount: 800, from: 0, to: 800 },
      { key: "expenses", kind: "down", amount: 300, from: 800, to: 500 },
      { key: "upkeep", kind: "down", amount: 100, from: 500, to: 400 },
      { key: "net", kind: "total", amount: 400, from: 0, to: 400 },
    ]);
    expect(waterfall.min).toBe(0);
    expect(waterfall.max).toBe(800);
  });

  it("keeps a debt week below zero so the net bar drops under the axis", () => {
    const waterfall = buildCashWaterfall({
      salary: 0,
      baseExpenses: 200,
      weeklyUpkeep: 0,
    });
    expect(waterfall.steps.map((step) => step.key)).toEqual(["expenses", "net"]);
    expect(waterfall.steps.at(-1)).toMatchObject({ from: 0, to: -200 });
    expect(waterfall.min).toBe(-200);
    expect(waterfall.max).toBe(0);
  });

  it("counts side hustle income as income", () => {
    const waterfall = buildCashWaterfall({
      salary: 500,
      sideHustleIncome: 100,
      baseExpenses: 0,
      weeklyUpkeep: 0,
    });
    expect(waterfall.steps[0]).toMatchObject({ key: "income", amount: 600, to: 600 });
  });

  it("positions a bar on the track, scaled to the full range", () => {
    const waterfall = buildCashWaterfall({
      salary: 800,
      baseExpenses: 300,
      weeklyUpkeep: 0,
    });
    const expenses = waterfall.steps[1];
    expect(positionWaterfallStep(expenses, waterfall.min, waterfall.max)).toEqual({
      leftPct: 62.5,
      widthPct: 37.5,
    });
  });

  it("does not divide by zero when every value is zero", () => {
    const waterfall = buildCashWaterfall({ salary: 0, baseExpenses: 0, weeklyUpkeep: 0 });
    const [net] = waterfall.steps;
    const position = positionWaterfallStep(net, waterfall.min, waterfall.max);
    expect(Number.isFinite(position.leftPct)).toBe(true);
    expect(Number.isFinite(position.widthPct)).toBe(true);
  });
});
