import { describe, expect, it, vi } from "vitest";
import type { FeedbackEvent } from "./feedbackEvents";
import { feedbackToBurst, feedbackToReveal, type CelebrationActions } from "./celebrationMap";
import { FEEDBACK_ANCHORS } from "./feedbackAnchors";

const actions = (): CelebrationActions => ({ equipTheme: vi.fn() });

describe("feedbackToReveal", () => {
  it("reveals a hire with confetti and a single Continue action", () => {
    const reveal = feedbackToReveal(
      { type: "hired", company: "Acme", seniority: "Junior", title: "Developer" },
      actions(),
    );

    expect(reveal).toMatchObject({ icon: "hired", confetti: true });
    expect(reveal?.details).toHaveLength(1);
    expect(reveal?.actions).toHaveLength(1);
    expect(reveal?.actions[0]).toMatchObject({ variant: "primary" });
  });

  it("reveals a promotion and a conversion alike, with confetti", () => {
    const promotion = feedbackToReveal(
      { type: "promoted", company: "Acme", salaryRaise: 120 },
      actions(),
    );
    expect(promotion).toMatchObject({ icon: "promoted", confetti: true });
  });

  it("offers Equip now for an unlocked theme and runs it through the action", () => {
    const deps = actions();
    const reveal = feedbackToReveal(
      { type: "themeUnlocked", themeId: "crt-terminal", themeName: "CRT Terminal" },
      deps,
    );

    expect(reveal).toMatchObject({ icon: "theme", confetti: false });
    expect(reveal?.actions).toHaveLength(2);
    expect(reveal?.actions[0]).toMatchObject({ variant: "primary" });

    reveal?.actions[0].onClick();
    expect(deps.equipTheme).toHaveBeenCalledWith("crt-terminal");
  });

  it("does not equip a theme when the player picks Later", () => {
    const deps = actions();
    const reveal = feedbackToReveal(
      { type: "themeUnlocked", themeId: "dracula", themeName: "Dracula" },
      deps,
    );

    reveal?.actions[1].onClick();
    expect(deps.equipTheme).not.toHaveBeenCalled();
  });

  it("reveals an achievement and offers Equip now when its reward is a theme", () => {
    const deps = actions();
    const reveal = feedbackToReveal(
      { type: "achievementUnlocked", achievementId: "ticketMachine" },
      deps,
    );
    expect(reveal).toMatchObject({
      icon: "achievement",
      title: "Achievement unlocked: Ticket Machine",
    });
    expect(reveal?.details[0]).toBe("Complete 10 Job Tasks.");
    expect(reveal?.details[1]).toContain("Reward:");
    expect(reveal?.actions).toHaveLength(2);
    reveal?.actions[0].onClick();
    expect(deps.equipTheme).toHaveBeenCalledWith("crt-terminal");
  });

  it("reveals a reward-less achievement with a single Continue action", () => {
    const reveal = feedbackToReveal(
      { type: "achievementUnlocked", achievementId: "firstPaycheck" },
      actions(),
    );
    expect(reveal?.title).toBe("Achievement unlocked: First Paycheck");
    expect(reveal?.details).toEqual(["Accept your first paid job."]);
    expect(reveal?.actions).toHaveLength(1);
    expect(
      feedbackToReveal({ type: "achievementUnlocked", achievementId: "nope" }, actions()),
    ).toBeNull();
  });

  it("returns no reveal for events outside Tier 3", () => {
    const others: FeedbackEvent[] = [
      { type: "taskClaimed", xp: 10, bonusXp: 0, learningBonusPercent: 0, softSkills: 0, learningSkills: 0 },
      { type: "perkChosen", perkName: "perk.name" },
      { type: "levelUp", level: 3 },
      { type: "jobOffer", company: "Acme" },
    ];
    for (const event of others) {
      expect(feedbackToReveal(event, actions()), event.type).toBeNull();
    }
  });
});

describe("feedbackToBurst", () => {
  it("bursts from the XP readout on level up", () => {
    expect(feedbackToBurst({ type: "levelUp", level: 4 })).toEqual({
      kind: "levelUp",
      anchor: FEEDBACK_ANCHORS.xp,
    });
  });

  it("does not burst for other moments", () => {
    expect(feedbackToBurst({ type: "hired", company: "A", seniority: "B", title: "C" })).toBeNull();
  });
});
