import i18n from "../i18n/config";
import type { FeedbackEvent } from "./feedbackEvents";
import type { ToastType } from "../store/useToastStore";

export interface FeedbackToast {
  type: ToastType;
  message: string;
}

export function feedbackToToast(event: FeedbackEvent): FeedbackToast | null {
  switch (event.type) {
    case "statDelta":
      return null;
    case "moneyDelta":
      return null;
    case "xpGain":
      return null;
    case "levelUp":
      return null;
    case "crit":
      return {
        type: "success",
        message: i18n.t("perks:notifications.luckyBreakCrit", {
          bonus: event.amount,
        }),
      };
    case "taskComplete":
      return {
        type: "info",
        message: i18n.t("jobs:task.completedReadyToClaim"),
      };
    case "taskClaimed":
      return {
        type: "success",
        message: i18n.t("jobs:task.rewardsClaimed", { xp: event.xp }),
      };
    case "courseComplete":
      return {
        type: "success",
        message: i18n.t("courses:courses.rewardsClaimed"),
      };
    case "courseEnrolled":
      return {
        type: "success",
        message: i18n.t("courses:courses.enrolled"),
      };
    case "courseDropped":
      return {
        type: "success",
        message: i18n.t("courses:courses.dropped"),
      };
    case "purchase":
      return {
        type: "success",
        message: i18n.t("shop:shop.itemPurchasedNamed", {
          name: event.itemName,
        }),
      };
    case "sale":
      return {
        type: "success",
        message: i18n.t("shop:shop.itemSold", {
          name: event.itemName,
          refund: event.refund,
        }),
      };
    case "consume":
      return null;
    case "jobOffer":
      return null;
    case "jobRejected":
      return {
        type: "warning",
        message: i18n.t("jobs:application.rejectedToast", {
          company: event.company,
        }),
      };
    case "hired":
      return {
        type: "success",
        message: i18n.t("jobs:application.acceptedToast", {
          company: event.company,
        }),
      };
    case "promoted":
      return {
        type: "success",
        message: i18n.t("jobs:conversion.acceptedToast", {
          company: event.company,
        }),
      };
    case "fired":
      return null;
    case "jobDeclined":
      return {
        type: "info",
        message: i18n.t("jobs:application.declinedToast", {
          company: event.company,
        }),
      };
    case "jobQuit":
      return {
        type: "success",
        message: i18n.t("jobs:jobs.quit"),
      };
    case "decompress":
      return {
        type: "success",
        message: i18n.t("decompress.success", {
          energy: event.energySpent,
          focus: event.focusGained,
        }),
      };
    case "promotionDenied":
      return {
        type: "warning",
        message: i18n.t("jobs:promotion.deniedToast", {
          weeks: event.cooldownWeeks,
        }),
      };
    case "playerNameUpdated":
      return {
        type: "success",
        message: i18n.t("common.playerNameUpdated"),
      };
    case "resetGame":
      return {
        type: "success",
        message: i18n.t("common.resetGameSuccess"),
      };
    case "endlessMode":
      return {
        type: "success",
        message: i18n.t("career:scorecard.endlessToast"),
      };
    case "themesAllUnlocked":
      return {
        type: "success",
        message: i18n.t("common:themes.allUnlockedToast"),
      };
    case "perkChosen":
      return {
        type: "success",
        message: i18n.t("perks:notifications.perkAcquired", {
          name: i18n.t(event.perkName),
        }),
      };
    case "themeUnlocked":
      return {
        type: "success",
        message: i18n.t("themes.unlockedToast", {
          theme: event.themeName,
          defaultValue: `Theme unlocked: ${event.themeName}! Check Settings to try it out.`,
        }),
      };
    case "achievementUnlocked":
      return null;
    case "minigameResult":
      return null;
    case "weekAdvanced":
      return null;
    case "skillGained": {
      const skillName =
        event.skill === "programmingSkills"
          ? i18n.t("common:stats.programmingSkills")
          : event.skill === "softSkills"
            ? i18n.t("common:stats.softSkills")
            : event.skill === "learningSkills"
              ? i18n.t("common:stats.learningSkills")
              : i18n.t(`common:skills.${event.skill}`, {
                  defaultValue: event.skill,
                });
      return {
        type: "success",
        message: i18n.t("common:skillGain", {
          amount: event.amount,
          skill: skillName,
          defaultValue: `+${event.amount} ${skillName}`,
        }),
      };
    }
    case "warning":
      return {
        type: "warning",
        message: i18n.t(`errors:${event.code}`, {
          defaultValue: i18n.t("errors:unknown"),
        }),
      };
    case "runEnded":
      return null;
    case "error":
      return {
        type: "error",
        message: i18n.t(`errors:${event.code}`, {
          defaultValue: i18n.t("errors:unknown"),
        }),
      };
  }
}
