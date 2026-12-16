import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  Crown,
  Globe,
  Layers,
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

const NewCareerSetup = () => {
  const { t } = useTranslation(["common", "career"]);
  const navigate = useNavigate();
  const startNewCareer = useGameStore((state) => state.startNewCareer);
  const careerHistory = useGameStore((state) => state.careerHistory);
  const language = useGameStore((state) => state.language);
  const setLanguage = useGameStore((state) => state.setLanguage);
  const hasReadStorageWarning = useGameStore(
    (state) => state.hasReadStorageWarning,
  );
  const setHasReadStorageWarning = useGameStore(
    (state) => state.setHasReadStorageWarning,
  );

  const [playerName, setPlayerName] = useState("");
  const [selectedGoal, setSelectedGoal] =
    useState<CareerGoalId>("climb_to_lead");
  const [nameError, setNameError] = useState<string | null>(null);

  const historySummary = summarizeCareerHistory(careerHistory);
  const personalBests = getPersonalBestsByGoal(careerHistory);

  const handleToggleLanguage = () => {
    setLanguage(language === "en" ? "es" : "en");
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = playerName.trim();
    if (!trimmed) {
      setNameError(t("career:setup.nameError"));
      return;
    }
    setNameError(null);
    startNewCareer({
      playerName: trimmed,
      careerGoalId: selectedGoal,
    });
    void navigate({ to: "/" });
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Developer Name Input */}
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

          {/* Career Goal Selection */}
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
                      {best && (
                        <span className="text-text-muted text-[11px]">
                          {best.fastestWinWeeks !== null
                            ? t("career:setup.goalPersonalBestWin", {
                                grade: best.bestGrade,
                                weeks: best.fastestWinWeeks,
                              })
                            : t("career:setup.goalPersonalBestGrade", {
                                grade: best.bestGrade,
                              })}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Baseline Summary + Submit */}
          <div className="flex flex-col gap-2.5 pt-1">
            <p className="text-text-muted text-center text-xs">
              {t("career:setup.baselineSummary")}
            </p>
            <button
              type="submit"
              className="ui-button-primary flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
            >
              <Rocket className="h-4 w-4" />
              <span>{t("career:setup.startButton")}</span>
            </button>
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
