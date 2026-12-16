import {
  Briefcase,
  GitBranch,
  HeartPulse,
  HelpCircle,
  Laptop,
  Lock,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  RandomEventCategory,
  RandomEventChoice,
  RandomEventChoiceId,
  RandomEventEffect,
} from "../../gameEngine/interfaces/RandomEvent";
import {
  getRandomEventById,
  isRandomEventChoiceAvailable,
} from "../../gameEngine/randomEvents";
import { useGameStore } from "../../store/useGameStore";
import { useActiveBlockingModal } from "../../week/useWeekGates";
import { Modal } from "../modals";

interface EffectChip {
  key: string;
  label: string;
  tone: "positive" | "negative" | "neutral";
}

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

function buildEffectChips(
  effects: RandomEventEffect,
  t: (key: string, options?: Record<string, unknown>) => string,
): EffectChip[] {
  const chips: EffectChip[] = [];

  if (effects.moneyDelta) {
    const sign = effects.moneyDelta > 0 ? "+" : "-";
    chips.push({
      key: "money",
      label: `${sign}$${Math.abs(effects.moneyDelta)}`,
      tone: effects.moneyDelta > 0 ? "positive" : "negative",
    });
  }
  if (effects.energyDelta) {
    const sign = effects.energyDelta > 0 ? "+" : "";
    chips.push({
      key: "energy",
      label: `${sign}${effects.energyDelta}⚡`,
      tone: effects.energyDelta > 0 ? "positive" : "negative",
    });
  }
  if (effects.focusDelta) {
    const sign = effects.focusDelta > 0 ? "+" : "";
    chips.push({
      key: "focus",
      label: `${sign}${effects.focusDelta}🧠`,
      tone: effects.focusDelta > 0 ? "positive" : "negative",
    });
  }
  if (effects.expDelta && effects.expDelta > 0) {
    chips.push({
      key: "exp",
      label: t("events:events.chips.xp", { amount: effects.expDelta }),
      tone: "positive",
    });
  }
  if (effects.programmingSkillsDelta) {
    chips.push({
      key: "prog",
      label: t("events:events.chips.programming", {
        sign: effects.programmingSkillsDelta > 0 ? "+" : "",
        amount: effects.programmingSkillsDelta,
      }),
      tone: effects.programmingSkillsDelta > 0 ? "positive" : "negative",
    });
  }
  if (effects.softSkillsDelta) {
    chips.push({
      key: "soft",
      label: t("events:events.chips.soft", {
        sign: effects.softSkillsDelta > 0 ? "+" : "",
        amount: effects.softSkillsDelta,
      }),
      tone: effects.softSkillsDelta > 0 ? "positive" : "negative",
    });
  }
  if (effects.learningSkillsDelta) {
    chips.push({
      key: "learn",
      label: t("events:events.chips.learning", {
        sign: effects.learningSkillsDelta > 0 ? "+" : "",
        amount: effects.learningSkillsDelta,
      }),
      tone: effects.learningSkillsDelta > 0 ? "positive" : "negative",
    });
  }
  if (effects.salaryRaisePercent && effects.salaryRaisePercent > 0) {
    chips.push({
      key: "salaryRaise",
      label: t("events:events.chips.salaryRaise", {
        percent: Math.round(effects.salaryRaisePercent * 100),
      }),
      tone: "positive",
    });
  }
  if (effects.bonusJobOffers && effects.bonusJobOffers > 0) {
    chips.push({
      key: "jobOffers",
      label: t("events:events.chips.jobOffers", {
        amount: effects.bonusJobOffers,
      }),
      tone: "positive",
    });
  }
  if (effects.resetJobSearchTries) {
    chips.push({
      key: "searchReset",
      label: t("events:events.chips.searchReset"),
      tone: "positive",
    });
  }
  if (effects.taskProgressBonus && effects.taskProgressBonus > 0) {
    chips.push({
      key: "taskProgress",
      label: t("events:events.chips.taskProgress", {
        amount: effects.taskProgressBonus,
      }),
      tone: "positive",
    });
  }
  if (effects.courseProgressBonus && effects.courseProgressBonus > 0) {
    chips.push({
      key: "courseProgress",
      label: t("events:events.chips.courseProgress", {
        amount: effects.courseProgressBonus,
      }),
      tone: "positive",
    });
  }
  if (effects.scheduleEvent) {
    chips.push({
      key: "scheduleEvent",
      label: t("events:events.chips.storyContinues"),
      tone: "neutral",
    });
  }

  return chips;
}

function getChipToneClasses(tone: EffectChip["tone"]): string {
  switch (tone) {
    case "positive":
      return "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
    case "negative":
      return "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30";
    case "neutral":
      return "bg-accent/12 text-accent border-accent/30";
  }
}

const RandomEventModal = () => {
  const { t } = useTranslation(["common", "events", "errors"]);
  const state = useGameStore((s) => s);
  const pendingEvent = state.randomEvents.pendingEvent;
  const hasActiveScorecard = state.activeScorecard !== null;
  const resolveRandomEvent = state.resolveRandomEvent;
  // One blocking decision at a time: the week warning and the recap come first.
  const blockingModal = useActiveBlockingModal();

  const eventDef = pendingEvent
    ? getRandomEventById(pendingEvent.eventId)
    : undefined;

  if (
    hasActiveScorecard ||
    !pendingEvent ||
    !eventDef ||
    blockingModal !== "randomEvent"
  ) {
    return null;
  }

  const handleSelectChoice = (choiceId: RandomEventChoiceId) => {
    resolveRandomEvent(choiceId);
  };

  const renderChoice = (choice: RandomEventChoice) => {
    const isAvailable = isRandomEventChoiceAvailable(state, choice);
    const chips = eventDef.isMysterious
      ? []
      : buildEffectChips(choice.effects, t);

    const requirementLabel = choice.requirement
      ? t(
          isAvailable
            ? "events:events.requirementUnlocked"
            : "events:events.requirementLocked",
          {
            stat: t(`events:events.stats.${choice.requirement.stat}`),
            min: choice.requirement.min,
          },
        )
      : null;

    return (
      <button
        key={choice.id}
        type="button"
        disabled={!isAvailable}
        onClick={() => handleSelectChoice(choice.id)}
        className={`ui-surface group flex w-full flex-col gap-2 p-3.5 text-left transition-all ${
          isAvailable
            ? "hover:border-accent hover:bg-background cursor-pointer active:scale-[0.99]"
            : "cursor-not-allowed opacity-55"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`text-sm font-bold transition-colors ${
              isAvailable ? "text-text group-hover:text-accent" : "text-text-muted"
            }`}
          >
            {t(choice.labelKey)}
          </span>
          {requirementLabel && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                isAvailable
                  ? "bg-accent/15 text-accent border-accent/40"
                  : "bg-background/70 text-text-muted border-border"
              }`}
            >
              {!isAvailable && <Lock className="h-3 w-3 shrink-0" />}
              {requirementLabel}
            </span>
          )}
        </div>

        <span className="text-text-muted text-xs leading-snug">
          {t(choice.previewKey)}
        </span>

        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {eventDef.isMysterious ? (
            <span className="bg-background/80 text-text-muted border-border inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold">
              <HelpCircle className="h-3 w-3 shrink-0" />
              {t("events:events.mysteriousEffect")}
            </span>
          ) : (
            chips.map((chip) => (
              <span
                key={chip.key}
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getChipToneClasses(chip.tone)}`}
              >
                {chip.label}
              </span>
            ))
          )}
        </div>
      </button>
    );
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
          {eventDef.rarity && eventDef.rarity !== "common" && (
            <span className="bg-accent/10 text-accent border-accent/30 inline-flex items-center rounded-full border px-2.5 py-0.5">
              {t(`events:events.rarity.${eventDef.rarity}`)}
            </span>
          )}
          {eventDef.isMysterious && (
            <span className="bg-background/80 text-text-muted border-border inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5">
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              {t("events:events.mysteriousBadge")}
            </span>
          )}
          {eventDef.isChainFollowUp && (
            <span className="bg-accent/15 text-accent border-accent/40 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5">
              <GitBranch className="h-3.5 w-3.5 shrink-0" />
              {t("events:events.chainFollowUpBadge")}
            </span>
          )}
        </div>

        <p className="text-text text-sm leading-relaxed text-pretty">
          {t(eventDef.promptKey)}
        </p>

        <div className="flex flex-col gap-2.5">
          <span className="text-text-muted text-xs font-semibold tracking-wide uppercase">
            {t("events:events.choice")}
          </span>

          {eventDef.choices.map(renderChoice)}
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
