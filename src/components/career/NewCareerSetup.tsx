import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Crown,
  Flame,
  Globe,
  Layers,
  Lock,
  Rocket,
  Trophy,
  Wallet,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  CAREER_GOALS,
  getPersonalBestsByGoal,
  summarizeCareerHistory,
} from "../../gameEngine/careerLifecycle";
import type { CareerGoalId } from "../../gameEngine/interfaces/CareerGoal";
import {
  BACKGROUNDS,
  CHALLENGE_MODIFIERS,
  DEFAULT_BACKGROUND_ID,
  isBackgroundUnlocked,
  isModifierUnlocked,
} from "../../gameEngine/runSetup";
import { useGameStore } from "../../store/useGameStore";
import StorageWarning from "../navigation/StorageWarning";

function getGoalIcon(goalId: CareerGoalId) {
  switch (goalId) {
    case "climb_to_lead":
      return <Crown className="h-5 w-5 shrink-0" />;
    case "financial_freedom":
      return <Wallet className="h-5 w-5 shrink-0" />;
    case "full_stack_polyglot":
      return <Layers className="h-5 w-5 shrink-0" />;
  }
}

const SETUP_STEPS = ["name", "goal", "background", "modifiers"] as const;
type SetupStep = (typeof SETUP_STEPS)[number];

const NewCareerSetup = () => {
  const { t } = useTranslation(["common", "career", "achievements"]);
  const navigate = useNavigate();
  const startNewCareer = useGameStore((state) => state.startNewCareer);
  const careerHistory = useGameStore((state) => state.careerHistory);
  const unlockedBackgrounds = useGameStore((state) => state.unlockedBackgrounds);
  const unlockedModifiers = useGameStore((state) => state.unlockedModifiers);
  const language = useGameStore((state) => state.language);
  const setLanguage = useGameStore((state) => state.setLanguage);
  const hasReadStorageWarning = useGameStore(
    (state) => state.hasReadStorageWarning,
  );
  const setHasReadStorageWarning = useGameStore(
    (state) => state.setHasReadStorageWarning,
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [playerName, setPlayerName] = useState("");
  const [selectedGoal, setSelectedGoal] =
    useState<CareerGoalId>("climb_to_lead");
  const [selectedBackground, setSelectedBackground] = useState(
    DEFAULT_BACKGROUND_ID,
  );
  const [selectedModifiers, setSelectedModifiers] = useState<string[]>([]);
  const [nameError, setNameError] = useState<string | null>(null);

  const step: SetupStep = SETUP_STEPS[stepIndex];
  const isLastStep = stepIndex === SETUP_STEPS.length - 1;

  const historySummary = summarizeCareerHistory(careerHistory);
  const personalBests = getPersonalBestsByGoal(careerHistory);

  const bonusScore = CHALLENGE_MODIFIERS.filter((modifier) =>
    selectedModifiers.includes(modifier.id),
  ).reduce((sum, modifier) => sum + modifier.scoreBonus, 0);

  const handleToggleLanguage = () => {
    setLanguage(language === "en" ? "es" : "en");
  };

  const toggleModifier = (id: string) => {
    setSelectedModifiers((current) =>
      current.includes(id)
        ? current.filter((modifierId) => modifierId !== id)
        : [...current, id],
    );
  };

  const goNext = () => {
    if (step === "name" && !playerName.trim()) {
      setNameError(t("career:setup.nameError"));
      return;
    }
    setNameError(null);
    setStepIndex((index) => Math.min(index + 1, SETUP_STEPS.length - 1));
  };

  const goBack = () => {
    setStepIndex((index) => Math.max(index - 1, 0));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isLastStep) {
      goNext();
      return;
    }
    const trimmed = playerName.trim();
    if (!trimmed) {
      setStepIndex(0);
      setNameError(t("career:setup.nameError"));
      return;
    }
    startNewCareer({
      playerName: trimmed,
      careerGoalId: selectedGoal,
      backgroundId: selectedBackground,
      activeModifiers: selectedModifiers,
    });
    void navigate({ to: "/" });
  };

  const renderLockedHint = (achievementId: string | undefined) => {
    if (!achievementId) return null;
    return (
      <span className="text-text-muted inline-flex items-start gap-1 text-[11px]">
        <Lock className="mt-0.5 h-3 w-3 shrink-0" />
        <span>
          {t("career:setup.lockedHint", {
            name: t(`achievements:achievements.items.${achievementId}.name`),
            description: t(
              `achievements:achievements.items.${achievementId}.description`,
            ),
          })}
        </span>
      </span>
    );
  };

  return (
    <main className="bg-background text-text flex min-h-screen flex-col items-center justify-center px-5 py-8">
      <div className="ui-card flex w-full max-w-lg flex-col gap-5 p-6 shadow-xl">
        {/* Top bar: Eyebrow + Quick Language Toggle */}
        <div className="flex items-center justify-between gap-3">
          <span className="bg-accent/15 text-accent border-accent/40 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide uppercase">
            <Rocket className="h-3.5 w-3.5" />
            {t("career:setup.eyebrow")}
          </span>
          <button
            type="button"
            onClick={handleToggleLanguage}
            className="ui-button-secondary inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{language.toUpperCase()}</span>
          </button>
        </div>

        {/* Heading & Intro */}
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("career:setup.title")}
          </h1>
          <p className="text-text-muted text-sm leading-relaxed text-pretty">
            {t("career:setup.subtitle")}
          </p>
        </div>

        {/* Returning player persistent highlight */}
        {historySummary.totalRuns > 0 && historySummary.bestGrade && (
          <div className="ui-surface flex items-center justify-between px-3.5 py-2 text-xs">
            <span className="text-text-muted flex items-center gap-1.5 font-medium">
              <Trophy className="text-warning h-4 w-4 shrink-0" />
              {t("career:history.title")}: {historySummary.totalRuns} ·{" "}
              {t("career:history.victories")}: {historySummary.victories}
            </span>
            <span className="text-accent font-bold">
              {t("career:history.bestGrade")}: {historySummary.bestGrade}
            </span>
          </div>
        )}

        {/* Step indicator */}
        <div
          className="flex flex-col gap-1.5"
          aria-label={t("career:setup.stepLabel", {
            current: stepIndex + 1,
            total: SETUP_STEPS.length,
          })}
        >
          <div className="flex gap-1.5">
            {SETUP_STEPS.map((id, index) => (
              <span
                key={id}
                className={`h-1.5 flex-1 rounded-full ${
                  index <= stepIndex ? "bg-accent" : "bg-surface"
                }`}
              />
            ))}
          </div>
          <span className="text-text-muted text-xs font-semibold">
            {t("career:setup.stepLabel", {
              current: stepIndex + 1,
              total: SETUP_STEPS.length,
            })}
            {" · "}
            {t(`career:setup.steps.${step}`)}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {step === "name" && (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="new-career-player-name"
                className="text-text text-sm font-semibold"
              >
                {t("career:setup.nameLabel")}
              </label>
              <input
                id="new-career-player-name"
                type="text"
                value={playerName}
                maxLength={32}
                autoFocus
                onChange={(event) => {
                  setPlayerName(event.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder={t("career:setup.namePlaceholder")}
                className="ui-input px-3.5 py-2.5 text-sm"
              />
              {nameError && (
                <p className="text-error text-xs font-medium">{nameError}</p>
              )}
            </div>
          )}

          {step === "goal" && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-text text-sm font-semibold">
                  {t("career:setup.goalSectionTitle")}
                </span>
                <span className="text-text-muted text-xs">
                  {t("career:setup.goalSectionHint")}
                </span>
              </div>

              <div className="flex flex-col gap-2.5" role="radiogroup">
                {CAREER_GOALS.map((goal) => {
                  const isSelected = selectedGoal === goal.id;
                  const best = personalBests[goal.id];
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedGoal(goal.id)}
                      className={`ui-surface flex w-full cursor-pointer items-start gap-3 p-3.5 text-left ${
                        isSelected
                          ? "border-accent ring-accent/40 ring-1"
                          : "hover:border-text-muted/60"
                      }`}
                    >
                      <div
                        className={`mt-0.5 rounded-md p-2 ${
                          isSelected
                            ? "bg-accent text-button-text"
                            : "bg-surface text-text-muted"
                        }`}
                      >
                        {getGoalIcon(goal.id)}
                      </div>
                      <div className="flex flex-1 flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text text-sm font-bold">
                            {t(goal.titleKey)}
                          </span>
                          {isSelected && (
                            <span className="text-accent inline-flex items-center gap-1 text-xs font-semibold">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {t("career:setup.selectedBadge")}
                            </span>
                          )}
                        </div>
                        <p className="text-text-muted text-xs leading-snug">
                          {t(goal.descriptionKey)}
                        </p>
                        <span className="text-xp text-[11px] font-semibold">
                          {t(goal.targetSummaryKey)}
                        </span>
                        <span className="text-text-muted text-[11px]">
                          {best
                            ? best.fastestWinWeeks !== null
                              ? t("career:setup.goalPersonalBestWin", {
                                  grade: best.bestGrade,
                                  weeks: best.fastestWinWeeks,
                                })
                              : t("career:setup.goalPersonalBestGrade", {
                                  grade: best.bestGrade,
                                })
                            : t("career:setup.goalNoBest")}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === "background" && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-text text-sm font-semibold">
                  {t("career:setup.backgroundSectionTitle")}
                </span>
                <span className="text-text-muted text-xs">
                  {t("career:setup.backgroundSectionHint")}
                </span>
              </div>

              <div className="flex flex-col gap-2.5" role="radiogroup">
                {BACKGROUNDS.map((background) => {
                  const unlocked = isBackgroundUnlocked(
                    background.id,
                    unlockedBackgrounds,
                  );
                  const isSelected = selectedBackground === background.id;
                  return (
                    <button
                      key={background.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-disabled={!unlocked}
                      onClick={() => {
                        if (unlocked) setSelectedBackground(background.id);
                      }}
                      className={`ui-surface flex w-full items-start gap-3 p-3.5 text-left ${
                        unlocked ? "cursor-pointer" : "cursor-not-allowed"
                      } ${
                        isSelected
                          ? "border-accent ring-accent/40 ring-1"
                          : unlocked
                            ? "hover:border-text-muted/60"
                            : "opacity-70"
                      }`}
                    >
                      <div className="flex flex-1 flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text text-sm font-bold">
                            {t(`career:backgrounds.${background.id}`)}
                          </span>
                          {isSelected && (
                            <span className="text-accent inline-flex items-center gap-1 text-xs font-semibold">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {t("career:setup.selectedBadge")}
                            </span>
                          )}
                          {!unlocked && (
                            <Lock className="text-text-muted h-3.5 w-3.5" />
                          )}
                        </div>
                        <p className="text-text-muted text-xs leading-snug">
                          {t(`career:backgroundDetails.${background.id}.flavour`)}
                        </p>
                        <span className="text-xp text-[11px] font-semibold">
                          {t(`career:backgroundDetails.${background.id}.effects`)}
                        </span>
                        {!unlocked && renderLockedHint(background.unlockAchievementId)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === "modifiers" && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-text text-sm font-semibold">
                  {t("career:setup.modifiersSectionTitle")}
                </span>
                <span className="text-text-muted text-xs">
                  {t("career:setup.modifiersSectionHint")}
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {CHALLENGE_MODIFIERS.map((modifier) => {
                  const unlocked = isModifierUnlocked(
                    modifier.id,
                    unlockedModifiers,
                  );
                  const isSelected = selectedModifiers.includes(modifier.id);
                  return (
                    <button
                      key={modifier.id}
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      aria-disabled={!unlocked}
                      onClick={() => {
                        if (unlocked) toggleModifier(modifier.id);
                      }}
                      className={`ui-surface flex w-full items-start gap-3 p-3.5 text-left ${
                        unlocked ? "cursor-pointer" : "cursor-not-allowed"
                      } ${
                        isSelected
                          ? "border-warning ring-warning/40 ring-1"
                          : unlocked
                            ? "hover:border-text-muted/60"
                            : "opacity-70"
                      }`}
                    >
                      <div className="flex flex-1 flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text inline-flex items-center gap-1.5 text-sm font-bold">
                            <Flame className="text-warning h-3.5 w-3.5" />
                            {t(`career:modifiers.${modifier.id}`)}
                          </span>
                          <span className="text-warning text-xs font-semibold">
                            {t("career:setup.modifierScore", {
                              score: modifier.scoreBonus,
                            })}
                          </span>
                          {!unlocked && (
                            <Lock className="text-text-muted h-3.5 w-3.5" />
                          )}
                        </div>
                        <p className="text-text-muted text-xs leading-snug">
                          {t(`career:modifierDetails.${modifier.id}.effect`)}
                        </p>
                        {!unlocked && renderLockedHint(modifier.unlockAchievementId)}
                      </div>
                    </button>
                  );
                })}
              </div>
              {selectedModifiers.length > 0 && (
                <span className="text-warning text-xs font-semibold">
                  {t("career:setup.modifierScoreTotal", { score: bonusScore })}
                </span>
              )}
            </div>
          )}

          {/* Baseline Summary + Navigation */}
          <div className="flex flex-col gap-2.5 pt-1">
            {step === "name" && (
              <p className="text-text-muted text-center text-xs">
                {t("career:setup.baselineSummary")}
              </p>
            )}
            <div className="flex gap-2.5">
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={goBack}
                  className="ui-button-secondary flex cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t("career:setup.backButton")}</span>
                </button>
              )}
              {isLastStep ? (
                <button
                  type="submit"
                  className="ui-button-primary flex flex-1 cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
                >
                  <Rocket className="h-4 w-4" />
                  <span>{t("career:setup.startButton")}</span>
                </button>
              ) : (
                <button
                  type="submit"
                  className="ui-button-primary flex flex-1 cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
                >
                  <span>{t("career:setup.nextButton")}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
      {/* Shown once at setup (GDD 06 · Onboarding); Settings keeps the text. */}
      {!hasReadStorageWarning && (
        <StorageWarning
          handleReadAlert={() => setHasReadStorageWarning(true)}
        />
      )}
    </main>
  );
};

export default NewCareerSetup;
