import i18n from "../i18n/config";
import { THEMES } from "../data/themes";
import {
  getAchievementDefinition,
  type AchievementReward,
} from "../gameEngine/achievements";
import type { ThemeId } from "../gameEngine/interfaces/Theme";
import { FEEDBACK_ANCHORS } from "./feedbackAnchors";
import type { FeedbackEvent } from "./feedbackEvents";

/** Icons a reveal can show. The overlay maps each one to a Lucide icon. */
export type RevealIcon = "hired" | "promoted" | "theme" | "achievement";

export interface RevealAction {
  label: string;
  variant: "primary" | "secondary";
  /** Runs first; the overlay dismisses the reveal after it. */
  onClick: () => void;
}

/**
 * A Tier 3 reveal (GDD 05 · reward ladder): a centred overlay with a staged
 * title, icon pop and details. It is data only, so any feature can enqueue one.
 */
export interface RevealInput {
  icon: RevealIcon;
  title: string;
  details: string[];
  /** Confetti in theme colours. Reduced motion turns it off. */
  confetti: boolean;
  actions: RevealAction[];
}

/** A Tier 2 banner burst (GDD 05): particles spill from a registered anchor. */
export interface BurstInput {
  kind: "levelUp";
  anchor: string;
}

export interface CelebrationActions {
  equipTheme: (themeId: ThemeId) => void;
}

/**
 * The one table that turns a FeedbackEvent into a reveal overlay. Events with
 * no reveal return null. Their pills and floaters still come from their own tables.
 */
export function feedbackToReveal(
  event: FeedbackEvent,
  actions: CelebrationActions,
): RevealInput | null {
  switch (event.type) {
    case "hired":
      return {
        icon: "hired",
        title: i18n.t("common:reveal.hired.title"),
        details: [
          i18n.t("common:reveal.hired.details", {
            seniority: event.seniority,
            title: event.title,
            company: event.company,
          }),
        ],
        confetti: true,
        actions: [continueAction()],
      };
    case "promoted":
      return {
        icon: "promoted",
        title: i18n.t("common:reveal.promoted.title"),
        details: [
          i18n.t("common:reveal.promoted.details", {
            company: event.company,
            raise: event.salaryRaise.toLocaleString(),
          }),
        ],
        confetti: true,
        actions: [continueAction()],
      };
    case "themeUnlocked":
      return {
        icon: "theme",
        title: i18n.t("common:reveal.theme.title"),
        details: [i18n.t("common:reveal.theme.details", { theme: event.themeName })],
        confetti: false,
        actions: [
          {
            label: i18n.t("common:reveal.theme.equipNow"),
            variant: "primary",
            onClick: () => actions.equipTheme(event.themeId as ThemeId),
          },
          {
            label: i18n.t("common:reveal.theme.later"),
            variant: "secondary",
            onClick: () => {},
          },
        ],
      };
    case "achievementUnlocked": {
      const def = getAchievementDefinition(event.achievementId);
      if (!def) return null;
      const details = [
        i18n.t(`achievements:achievements.items.${def.id}.description`),
        ...(def.reward ? [describeReward(def.reward)] : []),
      ];
      const themeReward = def.reward?.kind === "theme" ? def.reward.id : null;
      return {
        icon: "achievement",
        title: i18n.t("achievements:achievements.reveal.title", {
          name: i18n.t(`achievements:achievements.items.${def.id}.name`),
        }),
        details,
        confetti: def.tier !== "bronze",
        actions: themeReward
          ? [
              {
                label: i18n.t("common:reveal.theme.equipNow"),
                variant: "primary",
                onClick: () => actions.equipTheme(themeReward),
              },
              {
                label: i18n.t("common:reveal.theme.later"),
                variant: "secondary",
                onClick: () => {},
              },
            ]
          : [continueAction()],
      };
    }
    default:
      return null;
  }
}

/** One line naming what an achievement reward unlocks. */
export function describeReward(reward: AchievementReward): string {
  const name =
    reward.kind === "theme"
      ? i18n.t(THEMES[reward.id].nameKey, { defaultValue: THEMES[reward.id].name })
      : i18n.t(`achievements:achievements.rewardNames.${reward.id}`, {
          defaultValue: reward.id,
        });
  return i18n.t(`achievements:achievements.rewards.${reward.kind}`, { name });
}

/** Banner bursts for moments in the Tier 2 band. */
export function feedbackToBurst(event: FeedbackEvent): BurstInput | null {
  switch (event.type) {
    case "levelUp":
      return { kind: "levelUp", anchor: FEEDBACK_ANCHORS.xp };
    default:
      return null;
  }
}

function continueAction(): RevealAction {
  return {
    label: i18n.t("common:common.continue"),
    variant: "primary",
    onClick: () => {},
  };
}
