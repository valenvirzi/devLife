import {
  Briefcase,
  HeartPulse,
  Laptop,
  Lock,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  AppliedRandomEventSummary,
  RandomEventCategory,
  RandomEventChoiceId,
} from "../../gameEngine/interfaces/RandomEvent";
import { getRandomEventById } from "../../gameEngine/randomEvents";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import { Modal } from "../modals";

function getCategoryIcon(category: RandomEventCategory) {
  switch (category) {
    case "work":
      return <Briefcase className="h-4 w-4 shrink-0" />;
    case "career":
      return <Sparkles className="h-4 w-4 shrink-0" />;
    case "personal":
      return <Laptop className="h-4 w-4 shrink-0" />;
    case "market":
      return <TrendingUp className="h-4 w-4 shrink-0" />;
    case "stress":
      return <HeartPulse className="h-4 w-4 shrink-0" />;
  }
}

function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

function formatSignedMoney(value: number): string {
  if (value > 0) return `+$${value}`;
  if (value < 0) return `-$${Math.abs(value)}`;
  return "$0";
}

const RandomEventModal = () => {
  const { t } = useTranslation(["common", "events", "errors"]);
  const pendingEvent = useGameStore((state) => state.randomEvents.pendingEvent);
  const hasActiveScorecard = useGameStore(
    (state) => state.activeScorecard !== null,
  );
  const resolveRandomEvent = useGameStore((state) => state.resolveRandomEvent);

  const eventDef = pendingEvent
    ? getRandomEventById(pendingEvent.eventId)
    : undefined;

  if (hasActiveScorecard || !pendingEvent || !eventDef) {
    return null;
  }

  const buildDeltaSummary = (summary: AppliedRandomEventSummary): string => {
    const parts: string[] = [];

    if (summary.moneyDelta !== 0) {
      parts.push(formatSignedMoney(summary.moneyDelta));
    }
    if (summary.energyDelta !== 0) {
      parts.push(
        `${formatSigned(summary.energyDelta)} ${t("common:stats.energy")}`,
      );
    }
    if (summary.focusDelta !== 0) {
      parts.push(
        `${formatSigned(summary.focusDelta)} ${t("common:stats.focus")}`,
      );
    }
    if (summary.expGained > 0) {
      parts.push(`+${summary.expGained} ${t("common:stats.xp")}`);
    }
    if (summary.levelsGained > 0) {
      parts.push(
        t("events:events.outcome.levelUp", { count: summary.levelsGained }),
      );
    }
    if (summary.programmingSkillsDelta !== 0) {
      parts.push(
        `${formatSigned(summary.programmingSkillsDelta)} ${t("common:stats.programming")}`,
      );
    }
    if (summary.softSkillsDelta !== 0) {
      parts.push(
        `${formatSigned(summary.softSkillsDelta)} ${t("common:stats.softSkills")}`,
      );
    }
    if (summary.learningSkillsDelta !== 0) {
      parts.push(
        `${formatSigned(summary.learningSkillsDelta)} ${t("common:stats.learning")}`,
      );
    }
    for (const [skillKey, delta] of Object.entries(summary.skillsGained)) {
      if (delta !== 0) {
        parts.push(
          `${formatSigned(delta)} ${t(`common:skills.${skillKey}`, { defaultValue: skillKey })}`,
        );
      }
    }
    if (summary.salaryRaiseAmount > 0) {
      parts.push(
        t("events:events.outcome.salaryRaise", {
          amount: summary.salaryRaiseAmount,
        }),
      );
    }
    if (summary.bonusJobOffersAdded > 0) {
      parts.push(
        t("events:events.outcome.bonusOffer", {
          count: summary.bonusJobOffersAdded,
        }),
      );
    }
    if (summary.jobSearchTriesReset) {
      parts.push(t("events:events.outcome.searchReset"));
    }
    if (summary.taskProgressAdded > 0) {
      parts.push(
        t("events:events.outcome.taskProgress", {
          amount: summary.taskProgressAdded,
        }),
      );
    }
    if (summary.courseProgressAdded > 0) {
      parts.push(
        t("events:events.outcome.courseProgress", {
          amount: summary.courseProgressAdded,
        }),
      );
    }

    return parts.join(" · ");
  };

  const handleSelectChoice = (choiceId: RandomEventChoiceId) => {
    const result = resolveRandomEvent(choiceId);
    if (!result.success) {
      toast.error(t("errors:unknown"));
      return;
    }

    const { summary } = result;
    const narrative = t(summary.outcomeKey);
    const deltaText = buildDeltaSummary(summary);
    const message = deltaText ? `${narrative} (${deltaText})` : narrative;

    const hasPositiveGain =
      summary.moneyDelta > 0 ||
      summary.expGained > 0 ||
      summary.focusDelta > 0 ||
      summary.energyDelta > 0 ||
      summary.bonusJobOffersAdded > 0 ||
      summary.salaryRaiseAmount > 0;

    if (hasPositiveGain) {
      toast.success(message);
    } else {
      toast.info(message);
    }
  };

  return (
    <Modal
      isOpen={true}
      showCloseButton={false}
      closeOnBackdropClick={false}
      closeOnEscape={false}
      size="md"
      title={t(eventDef.titleKey)}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="bg-accent/15 text-accent border-accent/40 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5">
            {getCategoryIcon(eventDef.category)}
            {t(`events:events.categories.${eventDef.category}`)}
          </span>
          <span className="bg-background/70 text-text-muted border-border inline-flex items-center rounded-full border px-2.5 py-0.5">
            {t("events:events.badge", { week: pendingEvent.triggeredWeek })}
          </span>
        </div>

        <p className="text-text text-sm leading-relaxed text-pretty">
          {t(eventDef.promptKey)}
        </p>

        <div className="flex flex-col gap-2.5">
          <span className="text-text-muted text-xs font-semibold tracking-wide uppercase">
            {t("events:events.choice")}
          </span>

          {eventDef.choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => handleSelectChoice(choice.id)}
              className="bg-background/60 border-border hover:border-accent hover:bg-background group flex w-full cursor-pointer flex-col gap-1 rounded-md border p-3.5 text-left transition-all active:scale-[0.99]"
            >
              <span className="text-text group-hover:text-accent text-sm font-bold transition-colors">
                {t(choice.labelKey)}
              </span>
              <span className="text-text-muted text-xs leading-snug">
                {t(choice.previewKey)}
              </span>
            </button>
          ))}
        </div>

        <div className="text-text-muted flex items-center gap-1.5 text-xs">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>{t("events:events.resolveRequiredHint")}</span>
        </div>
      </div>
    </Modal>
  );
};

export default RandomEventModal;
