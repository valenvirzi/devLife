import i18n from "../i18n/config";
import type { FeedbackEvent } from "./feedbackEvents";
import { isPreventableError } from "./preventableErrors";
import type {
  NotificationChip,
  NotificationInput,
  NotificationVariant,
} from "./notifications";

/** The sale Undo window from the GDD (within 5 s). */
export const UNDO_WINDOW_MS = 5000;

export interface NotificationActions {
  undoSale: (event: Extract<FeedbackEvent, { type: "sale" }>) => void;
}

/** Translated label for a skill key used by chips and the skill-gain notification. */
export function skillLabel(skill: string): string {
  if (skill === "programmingSkills") return i18n.t("common:stats.programmingSkills");
  if (skill === "softSkills") return i18n.t("common:stats.softSkills");
  if (skill === "learningSkills") return i18n.t("common:stats.learningSkills");
  return i18n.t(`common:skills.${skill}`, { defaultValue: skill });
}

function notification(
  variant: NotificationVariant,
  title: string,
  extra: Partial<NotificationInput> = {},
): NotificationInput {
  return { variant, title, ...extra };
}

/**
 * The one table that turns a FeedbackEvent into a notification pill.
 * Rewards are structured chips (never concatenated into the title).
 * Events with no pill (floaters, banners, reveals) return null.
 */
export function feedbackToNotification(
  event: FeedbackEvent,
  actions: NotificationActions,
): NotificationInput | null {
  switch (event.type) {
    case "statDelta":
    case "moneyDelta":
    case "xpGain":
    case "levelUp":
    case "consume":
    case "jobOffer":
    case "fired":
    case "achievementUnlocked":
    case "minigameResult":
    case "weekAdvanced":
    case "runEnded":
    case "progressGained":
      return null;
    case "crit":
      return notification("reward", i18n.t("common:notifications.luckyBreak"), {
        chips: [{ type: "progress", amount: event.amount }],
      });
    case "taskComplete":
      return notification("info", i18n.t("jobs:task.completedReadyToClaim"));
    case "taskClaimed": {
      const chips: NotificationChip[] = [{ type: "xp", amount: event.xp }];
      if (event.softSkills > 0) {
        chips.push({ type: "skill", skill: "softSkills", amount: event.softSkills });
      }
      if (event.learningSkills > 0) {
        chips.push({ type: "skill", skill: "learningSkills", amount: event.learningSkills });
      }
      return notification("reward", i18n.t("common:notifications.rewardsClaimed"), {
        chips,
      });
    }
    case "courseComplete":
      return notification("reward", i18n.t("courses:courses.rewardsClaimed"));
    case "courseEnrolled":
      return notification("success", i18n.t("courses:courses.enrolled"));
    case "courseDropped":
      return notification("success", i18n.t("courses:courses.dropped"));
    case "purchase":
      return notification("success", i18n.t("shop:shop.itemPurchasedNamed", { name: event.itemName }), {
        chips: [{ type: "money", amount: -event.cost }],
      });
    case "sale": {
      const chips: NotificationChip[] = [{ type: "money", amount: event.refund }];
      if (event.focusPenaltyApplied && event.focusPenaltyApplied > 0) {
        chips.push({ type: "focus", amount: -event.focusPenaltyApplied });
      }
      return notification("success", i18n.t("shop:shop.itemSold", { name: event.itemName }), {
        chips,
        action: {
          label: i18n.t("common:notifications.undo"),
          onClick: () => actions.undoSale(event),
        },
        durationMs: UNDO_WINDOW_MS,
      });
    }
    case "saleUndone":
      return notification("success", i18n.t("shop:shop.saleUndone", { name: event.itemName }));
    case "jobRejected":
      return notification("warning", i18n.t("jobs:application.rejectedToast", {
        company: event.company,
        focusLoss: event.focusLoss,
        gap: event.gap,
      }), {
        chips: [{ type: "focus", amount: -event.focusLoss }],
      });
    case "hired":
      return notification("success", i18n.t("jobs:application.acceptedToast", {
        company: event.company,
        seniority: event.seniority,
        title: event.title,
      }));
    case "promoted":
      return notification("success", i18n.t("jobs:conversion.acceptedToast", {
        company: event.company,
      }));
    case "jobDeclined":
      return notification("info", i18n.t("jobs:application.declinedToast", {
        company: event.company,
      }));
    case "jobQuit":
      return notification("success", i18n.t("jobs:jobs.quit"));
    case "decompress":
      return notification("success", i18n.t("common:notifications.decompressed"), {
        chips: [
          { type: "energy", amount: -event.energySpent },
          { type: "focus", amount: event.focusGained },
        ],
      });
    case "promotionDenied":
      return notification("warning", i18n.t("jobs:promotion.deniedToast", {
        weeks: event.cooldownWeeks,
      }));
    case "playerNameUpdated":
      return notification("success", i18n.t("common:common.playerNameUpdated"));
    case "resetGame":
      return notification("success", i18n.t("common:common.resetGameSuccess"));
    case "endlessMode":
      return notification("success", i18n.t("career:scorecard.endlessToast"));
    case "themesAllUnlocked":
      return notification("success", i18n.t("common:themes.allUnlockedToast"));
    case "perkChosen":
      return notification("reward", i18n.t("perks:notifications.perkAcquired", {
        name: i18n.t(event.perkName),
      }));
    case "themeUnlocked":
      return notification("reward", i18n.t("common:themes.unlockedToast", {
        theme: event.themeName,
      }));
    case "skillGained":
      return notification("success", i18n.t("common:notifications.skillUp"), {
        chips: [{ type: "skill", skill: event.skill, amount: event.amount }],
        dedupeKey: `skill:${event.skill}`,
      });
    case "warning":
      return notification("warning", i18n.t(`errors:${event.code}`, {
        defaultValue: i18n.t("errors:unknown"),
      }));
    case "error":
      // Preventable errors render as disabled buttons with a reason instead.
      if (isPreventableError(event.code)) return null;
      return notification("danger", i18n.t(`errors:${event.code}`, {
        defaultValue: i18n.t("errors:unknown"),
      }));
  }
}
