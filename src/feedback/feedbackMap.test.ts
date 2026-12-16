import { describe, expect, it, vi } from "vitest";
import type { FeedbackEvent } from "./feedbackEvents";
import { UNDO_WINDOW_MS, feedbackToNotification, type NotificationActions } from "./feedbackMap";

const actions = (): NotificationActions => ({ undoSale: vi.fn() });

describe("feedbackToNotification", () => {
  it("maps every former toast moment to a notification", () => {
    const formerToastEvents: FeedbackEvent[] = [
      { type: "crit", amount: 5 },
      { type: "taskComplete" },
      { type: "taskClaimed", xp: 45, bonusXp: 0, learningBonusPercent: 0, softSkills: 1, learningSkills: 0 },
      { type: "courseComplete" },
      { type: "courseEnrolled", courseName: "Rust" },
      { type: "courseDropped" },
      { type: "purchase", itemName: "Desk", cost: 340 },
      { type: "sale", shopItemId: "desk", itemName: "Desk", refund: 170 },
      { type: "jobRejected", company: "Acme", focusLoss: 5, gap: "Experience" },
      { type: "jobDeclined", company: "Acme" },
      { type: "jobQuit" },
      { type: "decompress", energySpent: 25, focusGained: 10 },
      { type: "promotionDenied", cooldownWeeks: 2 },
      { type: "playerNameUpdated" },
      { type: "resetGame" },
      { type: "endlessMode" },
      { type: "themesAllUnlocked" },
      { type: "perkChosen", perkName: "perk.name" },
      { type: "skillGained", skill: "programmingSkills", amount: 1 },
      { type: "warning", code: "maxSearchTriesReached" },
      { type: "error", code: "unexpectedFailure" },
    ];

    for (const event of formerToastEvents) {
      expect(feedbackToNotification(event, actions()), event.type).not.toBeNull();
    }
  });

  it("returns no pill for events that never had a toast", () => {
    const silent: FeedbackEvent[] = [
      { type: "statDelta", stat: "energy", amount: -5 },
      { type: "moneyDelta", amount: 10 },
      { type: "xpGain", amount: 3 },
      { type: "levelUp", level: 2 },
      { type: "consume", itemName: "Coffee", energyDelta: 10, focusDelta: 0 },
      { type: "jobOffer", company: "Acme" },
      { type: "fired" },
      { type: "achievementUnlocked", achievementId: "first" },
      { type: "minigameResult", grade: "A", progressAdded: 4 },
      { type: "weekAdvanced", week: 3 },
      { type: "runEnded", outcome: "victory" },
      { type: "progressGained", amount: 4, anchor: "current-job-task" },
      // Tier 3 reveals live in celebrationMap.ts, not in the pill table.
      { type: "hired", company: "Acme", seniority: "Junior", title: "Dev" },
      { type: "promoted", company: "Acme", salaryRaise: 100 },
      { type: "themeUnlocked", themeId: "crt", themeName: "CRT" },
      { type: "error", code: "notEnoughMoney" },
      { type: "error", code: "insufficient_energy" },
      { type: "error", code: "courseLocked" },
    ];

    for (const event of silent) {
      expect(feedbackToNotification(event, actions()), event.type).toBeNull();
    }
  });

  it("carries rewards as structured chips, never as numbers in the title", () => {
    const claimed = feedbackToNotification(
      { type: "taskClaimed", xp: 45, bonusXp: 0, learningBonusPercent: 0, softSkills: 1, learningSkills: 2 },
      actions(),
    );
    expect(claimed).toMatchObject({
      variant: "reward",
      chips: [
        { type: "xp", amount: 45 },
        { type: "skill", skill: "softSkills", amount: 1 },
        { type: "skill", skill: "learningSkills", amount: 2 },
      ],
    });
    expect(claimed?.title).not.toMatch(/\d/);

    const decompressed = feedbackToNotification(
      { type: "decompress", energySpent: 25, focusGained: 10 },
      actions(),
    );
    expect(decompressed?.chips).toEqual([
      { type: "energy", amount: -25 },
      { type: "focus", amount: 10 },
    ]);
    expect(decompressed?.title).not.toMatch(/\d/);
  });

  it("maps unexpected errors to danger and warnings to warning", () => {
    expect(feedbackToNotification({ type: "error", code: "unexpectedFailure" }, actions())?.variant).toBe("danger");
    expect(feedbackToNotification({ type: "warning", code: "maxSearchTriesReached" }, actions())?.variant).toBe("warning");
  });

  it("gives a sale a 5 s Undo action that calls undoSale with the sale", () => {
    const handlers = actions();
    const sale: Extract<FeedbackEvent, { type: "sale" }> = {
      type: "sale",
      shopItemId: "desk",
      itemName: "Desk",
      refund: 170,
      focusPenaltyApplied: 10,
    };

    const input = feedbackToNotification(sale, handlers);

    expect(input?.durationMs).toBe(UNDO_WINDOW_MS);
    expect(UNDO_WINDOW_MS).toBe(5000);
    expect(input?.chips).toEqual([
      { type: "money", amount: 170 },
      { type: "focus", amount: -10 },
    ]);
    input?.action?.onClick();
    expect(handlers.undoSale).toHaveBeenCalledWith(sale);
  });

  it("dedupes skill gains per skill so separate skills keep their own chips", () => {
    const first = feedbackToNotification({ type: "skillGained", skill: "softSkills", amount: 1 }, actions());
    const second = feedbackToNotification({ type: "skillGained", skill: "programmingSkills", amount: 1 }, actions());
    expect(first?.dedupeKey).toBe("skill:softSkills");
    expect(second?.dedupeKey).toBe("skill:programmingSkills");
  });
});
