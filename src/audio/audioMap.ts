import type { FeedbackEvent } from "../feedback/feedbackEvents";
import { isPreventableError } from "../feedback/preventableErrors";
import type { SoundId } from "./sounds";

/** Deaths get the quiet sting; wins and horizons get the fanfare. */
const RUN_ENDED_SOUND: Record<
  Extract<FeedbackEvent, { type: "runEnded" }>["outcome"],
  SoundId
> = {
  victory: "promotionFanfare",
  horizon: "promotionFanfare",
  burnout: "defeatSting",
  bankruptcy: "defeatSting",
};

/** Minigame actions: hits make a sound, misses make a warning. */
const MINIGAME_ACTION_SOUND: Record<
  Extract<FeedbackEvent, { type: "minigameAction" }>["action"],
  SoundId
> = {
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

/** A graded round: S and A sound like a completed task, F like a warning. */
function minigameGradeSound(grade: string): SoundId {
  if (grade === "S" || grade === "A") return "taskComplete";
  if (grade === "F") return "warning";
  return "workTick";
}

/**
 * The one table that turns a FeedbackEvent into sound effects (GDD 05 · Sound).
 * Events with no sound return []. Silence is deliberate for routine updates,
 * which keeps "how loud is this moment" a one-place decision.
 */
export function feedbackToSounds(event: FeedbackEvent): SoundId[] {
  switch (event.type) {
    // Tier 0 micro-feedback.
    case "progressGained":
      return ["workTick"];
    case "consume":
    case "decompress":
    case "courseEnrolled":
    case "courseDropped":
    case "jobDeclined":
    case "jobQuit":
      return ["tap"];
    case "crit":
      return ["crit"];

    // Money in and out.
    case "moneyDelta":
      return [event.amount >= 0 ? "coinIn" : "coinOut"];
    case "sale":
    case "taskClaimed":
      return ["coinIn"];
    case "purchase":
    case "saleUndone":
      return ["purchase"];

    // Tier 1 and 2 rewards.
    case "taskComplete":
      return ["taskComplete"];
    case "levelUp":
      return ["levelUp"];
    case "courseComplete":
    case "achievementUnlocked":
    case "themeUnlocked":
    case "jobOffer":
      return ["achievementChime"];
    case "perkDraftDealt":
      return ["perkFlip"];
    case "perkChosen":
      return ["perkPick"];

    // Tier 3 reveals.
    case "hired":
    case "promoted":
      return ["promotionFanfare"];

    // Setbacks.
    case "jobRejected":
    case "promotionDenied":
    case "warning":
      return ["warning"];
    case "fired":
      return ["danger"];
    case "error":
      // Preventable errors are shown as a disabled button, so they stay silent.
      return isPreventableError(event.code) ? [] : ["danger"];

    // Week transition and run end.
    case "weekAdvanced":
      return ["weekWhoosh"];
    case "runEnded":
      return [RUN_ENDED_SOUND[event.outcome]];

    // Minigames.
    case "minigameAction":
      return [MINIGAME_ACTION_SOUND[event.action]];
    case "minigameResult":
      return [minigameGradeSound(event.grade)];

    default:
      return [];
  }
}
