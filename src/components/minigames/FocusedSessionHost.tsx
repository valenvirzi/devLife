import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Flame, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getContextTier,
  scaleDuration,
  type FocusedSessionAssist,
  type FocusedSessionSummary,
  type MinigameContext,
} from "../../gameEngine/minigames/focusedSession";
import {
  createSeededRng,
  drawMinigame,
  getMinigameDefinition,
  getPayoffMultiplier,
  type MinigameDefinition,
  type MinigameParams,
} from "../../gameEngine/minigames/pool";
import { MINIGAME_DEFINITIONS } from "../../gameEngine/minigames/registry";
import { useGameStore } from "../../store/useGameStore";
import ProgressBar from "../ProgressBar";
import { AnimatedNumber } from "../motion/AnimatedNumber";
import { Pressable } from "../motion/Pressable";
import { useReducedMotion } from "../motion/useReducedMotion";
import { MINIGAME_COMPONENTS } from "./components";
import type { MinigameFinishMeta } from "./types";

const COUNTDOWN_STEP_MS = 800;
const COUNTDOWN_FROM = 3;
/** If a component never reports, the host closes the round as F after this grace. */
const FINISH_GRACE_MS = 1500;
const BAR_ANIMATION_DELAY_MS = 350;

interface RoundPlan {
  definition: MinigameDefinition;
  variantId: string | null;
  variantTitleKey: string | null;
  variantPayoffBonusPercent: number;
  seed: number;
  params: MinigameParams;
  durationMs: number;
  assist: FocusedSessionAssist;
  payoffMultiplier: number;
  /** Difficulty or tier the round was drawn at (counted for S-grade achievements). */
  difficulty: number;
  techKey?: string;
}

type Phase = "rules" | "countdown" | "playing" | "results";

interface FocusedSessionHostProps {
  context: MinigameContext;
  onClose: () => void;
}

const FocusedSessionHost = ({ context, onClose }: FocusedSessionHostProps) => {
  const { t } = useTranslation(["minigames", "common"]);
  const reduceMotion = useReducedMotion();
  const completeFocusedSession = useGameStore((s) => s.completeFocusedSession);

  const [plan] = useState<RoundPlan | null>(() => {
    const state = useGameStore.getState();
    const seed = Math.floor(Math.random() * 0x7fffffff);
    const rng = createSeededRng(seed);
    const draw = drawMinigame({
      pool: context,
      definitions: MINIGAME_DEFINITIONS,
      unlockedVariants: state.unlockedMinigameVariants,
      lastMinigameId: state.lastMinigameId,
      includeDevOnly: import.meta.env.DEV,
      rng,
    });
    if (!draw) return null;
    const definition = getMinigameDefinition(MINIGAME_DEFINITIONS, draw.minigameId);
    if (!definition) return null;
    const difficulty = Math.max(1, getContextTier(state, context));
    const techKey =
      context === "finalProject" ? state.currentCourse?.tech : undefined;
    const variant = definition.variants?.find((entry) => entry.id === draw.variantId);
    const extendedTime = state.settings.minigameExtendedTime;
    const usesTapAssist =
      definition.assist === "tapAssist" &&
      (state.settings.minigameTapAssist || extendedTime);
    const assist: FocusedSessionAssist = {
      extendedTime,
      tapAssist: usesTapAssist,
    };
    const variantPayoffBonusPercent =
      variant?.payoffMultiplier && variant.payoffMultiplier > 1
        ? Math.round((variant.payoffMultiplier - 1) * 100)
        : 0;
    return {
      definition,
      variantId: draw.variantId,
      variantTitleKey: variant?.titleKey ?? null,
      variantPayoffBonusPercent,
      seed,
      params: { ...definition.difficultyParams(difficulty, techKey), ...variant?.params },
      durationMs: scaleDuration(definition.durationFor(difficulty), assist),
      assist,
      payoffMultiplier: getPayoffMultiplier(definition, draw.variantId),
      difficulty,
      techKey,
    };
  });

  const [phase, setPhase] = useState<Phase>("rules");
  const [count, setCount] = useState(COUNTDOWN_FROM);
  const [summary, setSummary] = useState<FocusedSessionSummary | null>(null);
  const [leftEarly, setLeftEarly] = useState(false);
  const [failed, setFailed] = useState(false);
  const finishedRef = useRef(false);
  const continueRef = useRef<HTMLButtonElement>(null);

  const finish = useCallback(
    (performance: number, early = false, meta?: MinigameFinishMeta) => {
      if (finishedRef.current || !plan) return;
      finishedRef.current = true;
      const result = completeFocusedSession({
        context,
        minigameId: plan.definition.id,
        variantId: plan.variantId,
        modeKey: meta?.modeKey ?? null,
        counters: meta?.counters,
        difficulty: plan.difficulty,
        performance,
        assist: plan.assist,
        payoffMultiplier: plan.payoffMultiplier,
      });
      setLeftEarly(early);
      if (result.success) {
        setSummary(result.summary);
      } else {
        setFailed(true);
      }
      setPhase("results");
    },
    [completeFocusedSession, context, plan],
  );

  // A stable callback for the component, so its timers never restart on re-render.
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);
  const handleComponentFinish = useCallback(
    (performance: number, meta?: MinigameFinishMeta) =>
      finishRef.current(performance, false, meta),
    [],
  );

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count <= 0) {
      setPhase("playing");
      return;
    }
    const timeout = window.setTimeout(
      () => setCount((value) => value - 1),
      COUNTDOWN_STEP_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [phase, count]);

  useEffect(() => {
    if (phase !== "playing" || !plan) return;
    const timeout = window.setTimeout(
      () => finishRef.current(0),
      plan.durationMs + FINISH_GRACE_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [phase, plan]);

  const leave = useCallback(() => {
    if (phase === "playing") {
      finishRef.current(0, true);
    } else if (phase !== "results") {
      onClose();
    }
  }, [phase, onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (phase === "results") onClose();
        else leave();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
    };
  }, [phase, leave, onClose]);

  useEffect(() => {
    if (phase === "results") continueRef.current?.focus();
  }, [phase]);

  const [shownProgress, setShownProgress] = useState(0);
  useEffect(() => {
    if (!summary) return;
    setShownProgress(summary.progressBefore);
    const timeout = window.setTimeout(
      () => setShownProgress(summary.progressAfter),
      reduceMotion ? 0 : BAR_ANIMATION_DELAY_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [summary, reduceMotion]);

  const registration = plan ? MINIGAME_COMPONENTS[plan.definition.id] : undefined;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("host.dialogLabel")}
      className="bg-background text-text fixed inset-0 z-50 flex flex-col overflow-y-auto"
    >
      <div className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col gap-5 px-5 py-6">
        {!plan || !registration ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <p className="text-text-muted">{t("host.noMinigames")}</p>
            <button type="button" className="ui-button-secondary h-10 px-4 font-bold" onClick={onClose}>
              {t("host.close")}
            </button>
          </div>
        ) : (
          <>
            <header className="flex flex-col gap-1">
              <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
                {t("focusSession")}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold">{t(plan.definition.titleKey)}</h2>
                {plan.variantTitleKey && (
                  <span className="bg-primary/15 text-primary border-primary/40 rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-xs font-bold tracking-wide uppercase">
                    {t(plan.variantTitleKey)}
                  </span>
                )}
              </div>
            </header>

            {phase === "rules" && (
              <div className="flex flex-1 flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <h3 className="text-text-muted text-xs font-bold tracking-wider uppercase">
                    {t("host.rules")}
                  </h3>
                  <p className="text-pretty">{t(plan.definition.rulesKey)}</p>
                  {plan.variantPayoffBonusPercent > 0 && (
                    <p className="text-primary text-sm font-semibold">
                      {t("host.variantPayoff", {
                        percent: plan.variantPayoffBonusPercent,
                      })}
                    </p>
                  )}
                  {plan.assist.extendedTime && (
                    <p className="text-text-muted text-sm">{t("host.extendedTime")}</p>
                  )}
                  {plan.assist.tapAssist && (
                    <p className="text-text-muted text-sm">{t("host.tapAssist")}</p>
                  )}
                </div>
                {registration.Demo && <registration.Demo />}
                <div className="mt-auto flex gap-2">
                  <button type="button" className="ui-button-secondary h-11 flex-1 font-bold" onClick={onClose}>
                    {t("host.cancel")}
                  </button>
                  <Pressable
                    type="button"
                    autoFocus
                    className="ui-button-primary h-11 flex-1 cursor-pointer font-bold"
                    onClick={() => {
                      setCount(COUNTDOWN_FROM);
                      setPhase("countdown");
                    }}
                  >
                    {t("host.start")}
                  </Pressable>
                </div>
              </div>
            )}

            {phase === "countdown" && (
              <div className="flex flex-1 flex-col items-center justify-center gap-4">
                <motion.span
                  key={count}
                  aria-live="assertive"
                  className="font-mono text-7xl font-bold"
                  initial={reduceMotion ? false : { scale: 1.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.25 }}
                >
                  {count > 0 ? count : t("host.go")}
                </motion.span>
                <button type="button" className="ui-button-secondary h-10 px-4 font-bold" onClick={leave}>
                  {t("host.cancel")}
                </button>
              </div>
            )}

            {phase === "playing" && (
              <div className="flex flex-1 flex-col gap-4">
                <div
                  className="ui-progress-track h-2 overflow-hidden"
                  role="timer"
                  aria-label={t("host.timeLeft")}
                >
                  <motion.div
                    className="bg-primary h-full"
                    initial={{ width: "100%" }}
                    animate={{ width: "0%" }}
                    transition={{ duration: plan.durationMs / 1000, ease: "linear" }}
                  />
                </div>
                <div className="flex flex-1 items-center justify-center">
                  <registration.Component
                    params={plan.params}
                    seed={plan.seed}
                    durationMs={plan.durationMs}
                    assist={plan.assist}
                    techKey={plan.techKey}
                    onFinish={handleComponentFinish}
                  />
                </div>
                <button type="button" className="ui-button-secondary h-10 font-bold" onClick={leave}>
                  {t("host.leave")}
                </button>
              </div>
            )}

            {phase === "results" && (
              <div className="flex flex-1 flex-col gap-4" aria-live="polite">
                {failed || !summary ? (
                  <p className="text-error">{t("host.error")}</p>
                ) : (
                  <ResultsPanel summary={summary} shownProgress={shownProgress} leftEarly={leftEarly} />
                )}
                <Pressable
                  ref={continueRef}
                  type="button"
                  className="ui-button-primary mt-auto h-11 w-full cursor-pointer font-bold"
                  onClick={onClose}
                >
                  {t("host.continue")}
                </Pressable>
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
};

interface ResultsPanelProps {
  summary: FocusedSessionSummary;
  shownProgress: number;
  leftEarly: boolean;
}

const GRADE_COLOR: Record<string, string> = {
  S: "text-xp",
  A: "text-success",
  B: "text-primary",
  C: "text-warning",
  F: "text-error",
};

function ResultsPanel({ summary, shownProgress, leftEarly }: ResultsPanelProps) {
  const { t } = useTranslation("minigames");
  const crit = Math.max(
    0,
    summary.progressAdded - summary.baseProgress - summary.bonusProgress,
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <span
          className={`font-mono text-6xl font-bold ${GRADE_COLOR[summary.grade] ?? ""}`}
          aria-label={t("results.grade", { grade: summary.grade })}
        >
          {summary.grade}
        </span>
        <div className="flex flex-col">
          <span className="font-semibold">{t(`results.grades.${summary.grade}`)}</span>
          <span className="text-text-muted text-sm">
            {t("results.score", { score: Math.round(summary.performance * 100) })}
          </span>
          {summary.isNewBest && (
            <span className="text-accent text-xs font-bold">{t("results.newBest")}</span>
          )}
        </div>
      </div>
      {leftEarly && <p className="text-text-muted text-sm">{t("results.left")}</p>}

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-sm">
          <span className="text-text-muted">{t("results.progress")}</span>
          <span className="font-mono font-bold">
            <AnimatedNumber value={Math.floor(shownProgress)} />
            <span className="text-text-muted mx-1">/</span>
            {summary.requiredProgress}
          </span>
        </div>
        <ProgressBar
          color="bg-primary"
          height="h-4"
          current={shownProgress}
          max={summary.requiredProgress}
          isComplete={shownProgress >= summary.requiredProgress}
        />
      </div>

      <ul className="flex flex-col gap-1 text-sm">
        <li className="flex justify-between">
          <span className="text-text-muted">{t("results.base")}</span>
          <span className="font-mono">+{summary.baseProgress}</span>
        </li>
        <li className="flex justify-between">
          <span className="text-text-muted">{t("results.bonus")}</span>
          <span className="font-mono">+{summary.bonusProgress + crit}</span>
        </li>
        {summary.streakBonusPercent > 0 && summary.bonusProgress > 0 && (
          <li className="text-text-muted text-xs">
            {t("results.streakBonus", { percent: summary.streakBonusPercent })}
          </li>
        )}
        <li className="flex items-center justify-between">
          <span className="text-text-muted flex items-center gap-1">
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            {t("results.focusSpent", { count: summary.focusSpent })}
          </span>
        </li>
      </ul>

      <div className="flex flex-col gap-1 text-sm">
        <span className="flex items-center gap-1 font-semibold">
          <Flame
            className={`h-4 w-4 ${summary.streakAfter > 0 ? "text-warning" : "text-text-muted"}`}
            aria-hidden="true"
          />
          {summary.streakReset
            ? t("results.streakReset")
            : summary.streakAfter > 0
              ? t("results.streakUp", { count: summary.streakAfter })
              : t("results.streakNone")}
        </span>
        {summary.xpBurst > 0 && (
          <span className="text-xp font-semibold">
            {t("results.xpBurst", { count: summary.xpBurst })}
          </span>
        )}
        {summary.milestones.includes("achievement") && (
          <span className="text-accent font-semibold">{t("results.streakMilestone")}</span>
        )}
      </div>
    </div>
  );
}

export default FocusedSessionHost;
