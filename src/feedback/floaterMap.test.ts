import { describe, expect, it } from "vitest";
import { FEEDBACK_ANCHORS } from "./feedbackAnchors";
import type { FeedbackEvent } from "./feedbackEvents";
import { feedbackToFloaters } from "./floaterMap";

describe("feedbackToFloaters", () => {
  it("floats energy and focus changes over their header bars", () => {
    expect(feedbackToFloaters({ type: "statDelta", stat: "energy", amount: -12 })).toEqual([
      { anchor: FEEDBACK_ANCHORS.energy, variant: "delta", icon: "energy", text: "−12" },
    ]);
    expect(feedbackToFloaters({ type: "statDelta", stat: "focus", amount: 5 })).toEqual([
      { anchor: FEEDBACK_ANCHORS.focus, variant: "delta", icon: "focus", text: "+5" },
    ]);
  });

  it("honours an explicit anchor on a stat delta", () => {
    const [floater] = feedbackToFloaters({
      type: "statDelta",
      stat: "energy",
      amount: -3,
      anchor: "custom-anchor",
    });
    expect(floater.anchor).toBe("custom-anchor");
  });

  it("skips zero-amount deltas so nothing floats for a no-op", () => {
    expect(feedbackToFloaters({ type: "statDelta", stat: "focus", amount: 0 })).toEqual([]);
    expect(feedbackToFloaters({ type: "xpGain", amount: 0 })).toEqual([]);
  });

  it("floats the cash side of a purchase and a sale over the money balance", () => {
    expect(feedbackToFloaters({ type: "purchase", itemName: "Desk", cost: 340 })).toEqual([
      { anchor: FEEDBACK_ANCHORS.money, variant: "delta", icon: "money", text: "−$340" },
    ]);
    const sale = feedbackToFloaters({
      type: "sale",
      shopItemId: "desk",
      itemName: "Desk",
      refund: 170,
      focusPenaltyApplied: 10,
    });
    expect(sale.map((floater) => [floater.anchor, floater.text])).toEqual([
      [FEEDBACK_ANCHORS.money, "+$170"],
      [FEEDBACK_ANCHORS.focus, "−10"],
    ]);
  });

  it("floats both sides of a decompress", () => {
    expect(feedbackToFloaters({ type: "decompress", energySpent: 25, focusGained: 15 }).map(
      (floater) => [floater.anchor, floater.text],
    )).toEqual([
      [FEEDBACK_ANCHORS.energy, "−25"],
      [FEEDBACK_ANCHORS.focus, "+15"],
    ]);
  });

  it("floats XP from claims and course completions, and only when the amount is known", () => {
    expect(feedbackToFloaters({
      type: "taskClaimed",
      xp: 45,
      bonusXp: 0,
      learningBonusPercent: 0,
      softSkills: 0,
      learningSkills: 0,
    })).toMatchObject([{ anchor: FEEDBACK_ANCHORS.xp, icon: "xp", text: "+45" }]);
    expect(feedbackToFloaters({ type: "courseComplete" })).toEqual([]);
    expect(feedbackToFloaters({ type: "courseComplete", xp: 80 })).toMatchObject([
      { anchor: FEEDBACK_ANCHORS.xp, text: "+80" },
    ]);
  });

  it("floats progress over the work card that gained it", () => {
    expect(feedbackToFloaters({
      type: "progressGained",
      amount: 12,
      anchor: FEEDBACK_ANCHORS.courseFinalProject,
    })).toEqual([
      { anchor: FEEDBACK_ANCHORS.courseFinalProject, variant: "delta", icon: "progress", text: "+12" },
    ]);
  });

  it("stamps a crit on the work card that rolled it", () => {
    const [stamp] = feedbackToFloaters({ type: "crit", amount: 5 });
    expect(stamp).toMatchObject({ anchor: FEEDBACK_ANCHORS.currentJobTask, variant: "stamp" });
    expect(stamp.text).toMatch(/CRIT/);

    const courseStamp = feedbackToFloaters({
      type: "crit",
      amount: 5,
      anchor: FEEDBACK_ANCHORS.courseFinalProject,
    });
    expect(courseStamp[0].anchor).toBe(FEEDBACK_ANCHORS.courseFinalProject);
  });

  it("leaves events that other subscribers own with no floater", () => {
    const silent: FeedbackEvent[] = [
      { type: "consume", itemName: "Coffee", energyDelta: 10, focusDelta: 0 },
      { type: "weekAdvanced", week: 3 },
      { type: "error", code: "notEnoughEnergy" },
      { type: "taskComplete" },
      { type: "runEnded", outcome: "burnout" },
    ];
    for (const event of silent) {
      expect(feedbackToFloaters(event), event.type).toEqual([]);
    }
  });
});
