import { describe, expect, it, vi } from "vitest";
import type { FeedbackEvent } from "../feedback/feedbackEvents";
import { createHapticsDispatcher } from "./hapticsDispatcher";
import { feedbackToVibration, VIBRATION_PATTERNS } from "./patterns";
import { canVibrate, vibrate } from "./vibrate";

describe("feedbackToVibration", () => {
  it("uses the GDD tick for work and squash", () => {
    expect(feedbackToVibration({ type: "progressGained", amount: 3, anchor: "a" })).toBe("tick");
    expect(feedbackToVibration({ type: "minigameAction", minigameId: "bugSquash", action: "squash" }))
      .toBe("tick");
  });

  it("uses the GDD success and warning patterns", () => {
    expect(feedbackToVibration({ type: "taskComplete" })).toBe("success");
    expect(feedbackToVibration({ type: "taskClaimed", xp: 1, bonusXp: 0, learningBonusPercent: 0, softSkills: 0, learningSkills: 0 }))
      .toBe("success");
    expect(feedbackToVibration({ type: "jobRejected", company: "Acme", focusLoss: 5, gap: "x" }))
      .toBe("warning");
    expect(feedbackToVibration({ type: "error", code: "boom" })).toBe("warning");
  });

  it("uses the GDD celebration pattern for level-ups and wins", () => {
    expect(feedbackToVibration({ type: "levelUp", level: 2 })).toBe("celebration");
    expect(feedbackToVibration({ type: "runEnded", outcome: "victory" })).toBe("celebration");
  });

  it("gives a quiet warning, not a celebration, for a defeat", () => {
    expect(feedbackToVibration({ type: "runEnded", outcome: "burnout" })).toBe("warning");
  });

  it("stays silent for preventable errors and routine events", () => {
    expect(feedbackToVibration({ type: "error", code: "notEnoughEnergy" })).toBeNull();
    expect(feedbackToVibration({ type: "xpGain", amount: 4 })).toBeNull();
    expect(feedbackToVibration({ type: "minigameAction", minigameId: "keywordGuess", action: "match" }))
      .toBeNull();
    expect(feedbackToVibration({ type: "minigameResult", grade: "A", progressAdded: 2 })).toBeNull();
  });

  it("keeps every GDD pattern in the table", () => {
    expect(VIBRATION_PATTERNS.tick).toEqual([8]);
    expect(VIBRATION_PATTERNS.success).toEqual([12, 40, 12]);
    expect(VIBRATION_PATTERNS.warning).toEqual([30, 60, 30]);
    expect(VIBRATION_PATTERNS.celebration).toEqual([20, 30, 20, 30, 60]);
  });
});

describe("vibrate fallback", () => {
  it("returns false and does not throw where navigator.vibrate is missing", () => {
    expect(canVibrate({})).toBe(false);
    expect(canVibrate(undefined)).toBe(false);
    expect(() => vibrate([10], {})).not.toThrow();
    expect(vibrate([10], {})).toBe(false);
    expect(vibrate([10], undefined)).toBe(false);
  });

  it("calls navigator.vibrate with a copy of the pattern and returns its result", () => {
    const calls: number[][] = [];
    const nav = {
      vibrate(pattern: number[]) {
        calls.push(pattern);
        return true;
      },
    };
    const pattern = [12, 40, 12];
    expect(vibrate(pattern, nav)).toBe(true);
    expect(calls).toEqual([[12, 40, 12]]);
    expect(calls[0]).not.toBe(pattern);
  });

  it("swallows a refusal from the browser", () => {
    const nav = {
      vibrate: () => {
        throw new Error("not allowed before a gesture");
      },
    };
    expect(() => vibrate([8], nav)).not.toThrow();
    expect(vibrate([8], nav)).toBe(false);
  });
});

describe("createHapticsDispatcher", () => {
  const levelUp: FeedbackEvent = { type: "levelUp", level: 2 };

  it("vibrates the mapped pattern when haptics is on", () => {
    const vibrateFn = vi.fn(() => true);
    const dispatch = createHapticsDispatcher({ isEnabled: () => true, vibrate: vibrateFn });
    dispatch(levelUp);
    expect(vibrateFn).toHaveBeenCalledWith(VIBRATION_PATTERNS.celebration);
  });

  it("does not vibrate when the haptics setting is off", () => {
    const vibrateFn = vi.fn(() => true);
    const dispatch = createHapticsDispatcher({ isEnabled: () => false, vibrate: vibrateFn });
    dispatch(levelUp);
    expect(vibrateFn).not.toHaveBeenCalled();
  });

  it("does not vibrate for events without a pattern", () => {
    const vibrateFn = vi.fn(() => true);
    const dispatch = createHapticsDispatcher({ isEnabled: () => true, vibrate: vibrateFn });
    dispatch({ type: "xpGain", amount: 1 });
    expect(vibrateFn).not.toHaveBeenCalled();
  });
});
