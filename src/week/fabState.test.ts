import { describe, expect, it } from "vitest";
import {
  getFabBlockReason,
  getFabState,
  getUnspentEnergy,
  isFabDisabled,
  isWorkOpen,
  UNSPENT_ENERGY_SHARE,
  type FabStateInput,
} from "./fabState";
import { isAdvanceBlocked, type WeekGateInput } from "./weekPresentation";

const OPEN_GATE: WeekGateInput = {
  runActive: true,
  hasActiveScorecard: false,
  weekStage: "idle",
  hasPendingEvent: false,
  hasPendingConversionOffer: false,
  isPerkDraftOpen: false,
};

function input(overrides: Partial<FabStateInput> = {}): FabStateInput {
  return {
    gate: OPEN_GATE,
    advancing: false,
    currentEnergy: 10,
    energyMax: 100,
    hasIncompleteWork: false,
    ...overrides,
  };
}

describe("getFabBlockReason", () => {
  it("is null when nothing holds a decision", () => {
    expect(getFabBlockReason(OPEN_GATE)).toBeNull();
  });

  it("names the first blocker in the order the player clears them", () => {
    expect(getFabBlockReason({ ...OPEN_GATE, runActive: false })).toBe("runEnded");
    expect(
      getFabBlockReason({
        ...OPEN_GATE,
        hasActiveScorecard: true,
        weekStage: "modal",
        hasPendingEvent: true,
      }),
    ).toBe("scorecard");
    expect(
      getFabBlockReason({ ...OPEN_GATE, weekStage: "modal", hasPendingEvent: true }),
    ).toBe("weekWarning");
    expect(
      getFabBlockReason({
        ...OPEN_GATE,
        hasPendingEvent: true,
        hasPendingConversionOffer: true,
        isPerkDraftOpen: true,
      }),
    ).toBe("randomEvent");
    expect(
      getFabBlockReason({
        ...OPEN_GATE,
        hasPendingConversionOffer: true,
        isPerkDraftOpen: true,
      }),
    ).toBe("conversionOffer");
    expect(getFabBlockReason({ ...OPEN_GATE, isPerkDraftOpen: true })).toBe(
      "perkDraft",
    );
  });

  it("agrees with isAdvanceBlocked for every combination of gate flags", () => {
    const stages = ["idle", "animating", "card", "chip", "modal"] as const;
    for (const runActive of [true, false])
      for (const hasActiveScorecard of [true, false])
        for (const weekStage of stages)
          for (const hasPendingEvent of [true, false])
            for (const hasPendingConversionOffer of [true, false])
              for (const isPerkDraftOpen of [true, false]) {
                const gate: WeekGateInput = {
                  runActive,
                  hasActiveScorecard,
                  weekStage,
                  hasPendingEvent,
                  hasPendingConversionOffer,
                  isPerkDraftOpen,
                };
                expect(getFabBlockReason(gate) !== null).toBe(
                  isAdvanceBlocked(gate),
                );
              }
  });
});

describe("getUnspentEnergy", () => {
  it("shows the Energy count at or above the share of max with open work", () => {
    const half = 100 * UNSPENT_ENERGY_SHARE;
    expect(getUnspentEnergy(half, 100, true)).toBe(half);
    expect(getUnspentEnergy(64, 100, true)).toBe(64);
  });

  it("is hidden below the share, without open work, or with no max", () => {
    expect(getUnspentEnergy(49, 100, true)).toBeNull();
    expect(getUnspentEnergy(80, 100, false)).toBeNull();
    expect(getUnspentEnergy(80, 0, true)).toBeNull();
  });
});

describe("getFabState", () => {
  it("is idle with nothing to say", () => {
    expect(getFabState(input())).toEqual({ kind: "idle" });
  });

  it("shows the unspent badge when Energy is high and work is open", () => {
    expect(
      getFabState(input({ currentEnergy: 64, hasIncompleteWork: true })),
    ).toEqual({ kind: "badge", unspentEnergy: 64 });
  });

  it("is advancing while the sequence plays, even with Energy unspent", () => {
    expect(
      getFabState(
        input({ advancing: true, currentEnergy: 90, hasIncompleteWork: true }),
      ),
    ).toEqual({ kind: "advancing" });
  });

  it("is disabled with the reason, and never shows a badge while blocked", () => {
    const state = getFabState(
      input({
        gate: { ...OPEN_GATE, hasPendingEvent: true },
        currentEnergy: 90,
        hasIncompleteWork: true,
      }),
    );
    expect(state).toEqual({ kind: "disabled", reason: "randomEvent" });
    expect(isFabDisabled(state)).toBe(true);
  });

  it("stays idle or advancing, never disabled, for an open week", () => {
    expect(isFabDisabled(getFabState(input()))).toBe(false);
    expect(isFabDisabled(getFabState(input({ advancing: true })))).toBe(false);
  });
});

describe("isWorkOpen", () => {
  it("is open only while progress is short of the requirement", () => {
    expect(isWorkOpen({ currentProgress: 3, requiredProgress: 10 })).toBe(true);
    expect(isWorkOpen({ currentProgress: 10, requiredProgress: 10 })).toBe(false);
    expect(isWorkOpen(null)).toBe(false);
    expect(isWorkOpen(undefined)).toBe(false);
  });
});
