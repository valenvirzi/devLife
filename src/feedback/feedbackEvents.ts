export type FeedbackEvent =
  | { type: "statDelta"; stat: "energy" | "focus"; amount: number; anchor?: string }
  | { type: "moneyDelta"; amount: number; anchor?: string }
  | { type: "xpGain"; amount: number }
  | { type: "levelUp"; level: number }
  | { type: "crit"; amount: number; anchor?: string }
  | { type: "progressGained"; amount: number; anchor: string }
  | { type: "taskComplete"; taskName?: string }
  | {
      type: "taskClaimed";
      xp: number;
      bonusXp: number;
      learningBonusPercent: number;
      softSkills: number;
      learningSkills: number;
    }
  | { type: "courseComplete"; courseName?: string; xp?: number }
  | { type: "courseEnrolled"; courseName: string }
  | { type: "courseDropped"; courseName?: string }
  | { type: "purchase"; itemName: string; cost: number; isLifestyleUpgrade?: boolean }
  | {
      type: "sale";
      shopItemId: string;
      itemName: string;
      refund: number;
      isLifestyleDowngrade?: boolean;
      focusPenaltyApplied?: number;
    }
  | { type: "saleUndone"; itemName: string }
  | { type: "consume"; itemName: string; energyDelta: number; focusDelta: number }
  | { type: "jobOffer"; company: string }
  | { type: "jobRejected"; company: string; focusLoss: number; gap: string }
  | { type: "hired"; company: string; seniority: string; title: string }
  | { type: "promoted"; company: string; salaryRaise: number }
  | { type: "fired" }
  | { type: "jobDeclined"; company: string }
  | { type: "jobQuit" }
  | { type: "decompress"; energySpent: number; focusGained: number }
  | { type: "promotionDenied"; cooldownWeeks: number }
  | { type: "playerNameUpdated" }
  | { type: "resetGame" }
  | { type: "endlessMode" }
  | { type: "themesAllUnlocked" }
  | { type: "perkChosen"; perkName: string }
  | { type: "perkDraftDealt" }
  | { type: "themeUnlocked"; themeId: string; themeName: string }
  | { type: "achievementUnlocked"; achievementId: string }
  | { type: "minigameResult"; grade: string; progressAdded: number }
  | {
      type: "minigameAction";
      minigameId: string;
      action:
        | "squash"
        | "decoyTap"
        | "escape"
        | "spotBug"
        | "wrongTap"
        | "match"
        | "mismatch"
        | "deployTap"
        | "deployShip";
    }
  | { type: "weekAdvanced"; week: number }
  | { type: "skillGained"; skill: string; amount: number }
  | { type: "warning"; code: string }
  | { type: "runEnded"; outcome: "victory" | "burnout" | "bankruptcy" | "horizon" }
  | { type: "error"; code: string };
