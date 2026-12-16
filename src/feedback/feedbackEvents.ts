export type FeedbackEvent =
  | { type: "statDelta"; stat: "energy" | "focus"; amount: number; anchor?: string }
  | { type: "moneyDelta"; amount: number; anchor?: string }
  | { type: "xpGain"; amount: number }
  | { type: "levelUp"; level: number }
  | { type: "crit"; amount: number; anchor?: string }
  | { type: "taskComplete"; taskName?: string }
  | { type: "taskClaimed"; xp: number; softSkills: number; learningSkills: number }
  | { type: "courseComplete"; courseName?: string }
  | { type: "purchase"; itemName: string; cost: number }
  | { type: "sale"; itemName: string; refund: number }
  | { type: "consume"; itemName: string }
  | { type: "jobOffer"; company: string }
  | { type: "jobRejected"; company: string }
  | { type: "hired"; company: string }
  | { type: "promoted"; company: string; salaryRaise: number }
  | { type: "fired" }
  | { type: "perkChosen"; perkName: string }
  | { type: "themeUnlocked"; themeId: string; themeName: string }
  | { type: "achievementUnlocked"; achievementId: string }
  | { type: "minigameResult"; grade: string; progressAdded: number }
  | { type: "weekAdvanced"; week: number }
  | { type: "warning"; code: string }
  | { type: "runEnded"; outcome: "victory" | "burnout" | "bankruptcy" | "horizon" }
  | { type: "error"; code: string };
