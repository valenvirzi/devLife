import { describe, expect, it } from "vitest";
import type { FeedbackEvent } from "../feedback/feedbackEvents";
import { feedbackToSounds } from "./audioMap";
import { SOUND_IDS } from "./sounds";

describe("feedbackToSounds", () => {
  it("plays the work tick for each work action", () => {
    expect(feedbackToSounds({ type: "progressGained", amount: 4, anchor: "current-job-task" }))
      .toEqual(["workTick"]);
  });

  it("uses the sign of a money delta to pick coin in or coin out", () => {
    expect(feedbackToSounds({ type: "moneyDelta", amount: 150 })).toEqual(["coinIn"]);
    expect(feedbackToSounds({ type: "moneyDelta", amount: -20 })).toEqual(["coinOut"]);
  });

  it("maps purchases and sales to the shop sounds", () => {
    expect(feedbackToSounds({ type: "purchase", itemName: "Desk", cost: 340 })).toEqual(["purchase"]);
    expect(
      feedbackToSounds({
        type: "sale",
        shopItemId: "desk",
        itemName: "Desk",
        refund: 170,
      }),
    ).toEqual(["coinIn"]);
  });

  it("plays the fanfare for hires, promotions and wins, and the sting for defeats", () => {
    expect(feedbackToSounds({ type: "hired", company: "Acme", seniority: "Junior", title: "Dev" }))
      .toEqual(["promotionFanfare"]);
    expect(feedbackToSounds({ type: "promoted", company: "Acme", salaryRaise: 1000 }))
      .toEqual(["promotionFanfare"]);
    expect(feedbackToSounds({ type: "runEnded", outcome: "victory" })).toEqual(["promotionFanfare"]);
    expect(feedbackToSounds({ type: "runEnded", outcome: "horizon" })).toEqual(["promotionFanfare"]);
    expect(feedbackToSounds({ type: "runEnded", outcome: "burnout" })).toEqual(["defeatSting"]);
    expect(feedbackToSounds({ type: "runEnded", outcome: "bankruptcy" })).toEqual(["defeatSting"]);
  });

  it("maps every minigame action to a sound", () => {
    const expected: Record<string, string> = {
      squash: "minigameSquash",
      spotBug: "minigameSquash",
      deployTap: "minigameKey",
      match: "minigameKey",
      deployShip: "taskComplete",
      decoyTap: "warning",
      escape: "warning",
      wrongTap: "warning",
      mismatch: "warning",
    };
    for (const [action, sound] of Object.entries(expected)) {
      const event = {
        type: "minigameAction",
        minigameId: "bugSquash",
        action,
      } as FeedbackEvent;
      expect(feedbackToSounds(event), action).toEqual([sound]);
    }
  });

  it("maps minigame grades: S and A sound like a completed task, F like a warning", () => {
    const result = (grade: string): FeedbackEvent => ({
      type: "minigameResult",
      grade,
      progressAdded: 3,
    });
    expect(feedbackToSounds(result("S"))).toEqual(["taskComplete"]);
    expect(feedbackToSounds(result("A"))).toEqual(["taskComplete"]);
    expect(feedbackToSounds(result("B"))).toEqual(["workTick"]);
    expect(feedbackToSounds(result("C"))).toEqual(["workTick"]);
    expect(feedbackToSounds(result("F"))).toEqual(["warning"]);
  });

  it("stays silent for preventable errors and plays danger for unexpected ones", () => {
    expect(feedbackToSounds({ type: "error", code: "notEnoughEnergy" })).toEqual([]);
    expect(feedbackToSounds({ type: "error", code: "something_unexpected" })).toEqual(["danger"]);
  });

  it("stays silent for routine updates", () => {
    const silent: FeedbackEvent[] = [
      { type: "xpGain", amount: 10 },
      { type: "statDelta", stat: "energy", amount: -5 },
      { type: "skillGained", skill: "programmingSkills", amount: 1 },
      { type: "playerNameUpdated" },
      { type: "resetGame" },
    ];
    for (const event of silent) {
      expect(feedbackToSounds(event), event.type).toEqual([]);
    }
  });

  it("uses the perk flip on the draft deal and the perk pick on a choice", () => {
    expect(feedbackToSounds({ type: "perkDraftDealt" })).toEqual(["perkFlip"]);
    expect(feedbackToSounds({ type: "perkChosen", perkName: "perks.focus" })).toEqual(["perkPick"]);
  });

  it("covers every catalogued sound with at least one event", () => {
    const samples: FeedbackEvent[] = [
      { type: "progressGained", amount: 1, anchor: "a" },
      { type: "consume", itemName: "Coffee", energyDelta: 5, focusDelta: 0 },
      { type: "crit", amount: 2 },
      { type: "taskComplete" },
      { type: "moneyDelta", amount: 1 },
      { type: "moneyDelta", amount: -1 },
      { type: "purchase", itemName: "x", cost: 1 },
      { type: "levelUp", level: 2 },
      { type: "perkDraftDealt" },
      { type: "perkChosen", perkName: "p" },
      { type: "achievementUnlocked", achievementId: "a" },
      { type: "warning", code: "w" },
      { type: "error", code: "boom" },
      { type: "weekAdvanced", week: 2 },
      { type: "minigameAction", minigameId: "bugSquash", action: "squash" },
      { type: "minigameAction", minigameId: "keywordGuess", action: "match" },
      { type: "runEnded", outcome: "burnout" },
      { type: "consume", itemName: "Coffee", energyDelta: 5, focusDelta: 0 },
      { type: "hired", company: "Acme", seniority: "Junior", title: "Dev" },
      { type: "fired" },
      { type: "minigameAction", minigameId: "deployMash", action: "deployTap" },
    ];
    const reached = new Set(samples.flatMap((event) => feedbackToSounds(event)));
    for (const id of SOUND_IDS) {
      expect(reached.has(id), id).toBe(true);
    }
  });
});
