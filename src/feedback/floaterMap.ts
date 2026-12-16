import i18n from "../i18n/config";
import { FEEDBACK_ANCHORS } from "./feedbackAnchors";
import type { FeedbackEvent } from "./feedbackEvents";

export type FloaterIcon = "energy" | "focus" | "money" | "xp" | "progress";

/** `delta` rises and fades; `stamp` slams in with a small shake (crits). */
export type FloaterVariant = "delta" | "stamp";

export interface FloaterInput {
  /** A key of FEEDBACK_ANCHORS, or any registered anchor id. */
  anchor: string;
  variant: FloaterVariant;
  icon?: FloaterIcon;
  /** Already formatted, e.g. "+12", "−$340", "CRIT ×2". */
  text: string;
}

const SIGN_GAIN = "+";
const SIGN_LOSS = "−";

function signed(amount: number, prefix = ""): string {
  const sign = amount >= 0 ? SIGN_GAIN : SIGN_LOSS;
  return `${sign}${prefix}${Math.abs(amount)}`;
}

function delta(
  anchor: string,
  icon: FloaterIcon,
  amount: number,
  prefix = "",
): FloaterInput[] {
  if (!Number.isFinite(amount) || amount === 0) return [];
  return [{ anchor, variant: "delta", icon, text: signed(amount, prefix) }];
}

/**
 * The one table that turns a FeedbackEvent into anchored floaters (GDD 05 ·
 * micro-feedback). Each number floats where it lives: Energy and Focus over the
 * header bars, cash over the header balance, XP over the XP readout, and task
 * or project progress over the work card. Events with no floater return [].
 */
export function feedbackToFloaters(event: FeedbackEvent): FloaterInput[] {
  switch (event.type) {
    case "statDelta":
      return event.stat === "energy"
        ? delta(event.anchor ?? FEEDBACK_ANCHORS.energy, "energy", event.amount)
        : delta(event.anchor ?? FEEDBACK_ANCHORS.focus, "focus", event.amount);
    case "moneyDelta":
      return delta(event.anchor ?? FEEDBACK_ANCHORS.money, "money", event.amount, "$");
    case "purchase":
      return delta(FEEDBACK_ANCHORS.money, "money", -event.cost, "$");
    case "sale": {
      const floaters = delta(FEEDBACK_ANCHORS.money, "money", event.refund, "$");
      if (event.focusPenaltyApplied && event.focusPenaltyApplied > 0) {
        floaters.push(...delta(FEEDBACK_ANCHORS.focus, "focus", -event.focusPenaltyApplied));
      }
      return floaters;
    }
    case "decompress":
      return [
        ...delta(FEEDBACK_ANCHORS.energy, "energy", -event.energySpent),
        ...delta(FEEDBACK_ANCHORS.focus, "focus", event.focusGained),
      ];
    case "jobRejected":
      return delta(FEEDBACK_ANCHORS.focus, "focus", -event.focusLoss);
    case "xpGain":
      return delta(FEEDBACK_ANCHORS.xp, "xp", event.amount);
    case "taskClaimed":
      return delta(FEEDBACK_ANCHORS.xp, "xp", event.xp);
    case "courseComplete":
      return event.xp === undefined ? [] : delta(FEEDBACK_ANCHORS.xp, "xp", event.xp);
    case "levelUp":
      return [{
        anchor: FEEDBACK_ANCHORS.xp,
        variant: "delta",
        text: i18n.t("common:feedback.level", { level: event.level }),
      }];
    case "progressGained":
      return delta(event.anchor, "progress", event.amount);
    case "crit":
      return [{
        anchor: event.anchor ?? FEEDBACK_ANCHORS.currentJobTask,
        variant: "stamp",
        text: i18n.t("common:feedback.crit"),
      }];
    default:
      return [];
  }
}
