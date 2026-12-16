import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ArrowLeft, ArrowRight, Flame, GitCommitHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { emitFeedback } from "../../../feedback/feedbackBus";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import { useReducedMotion } from "../../motion/useReducedMotion";
import type { MinigameComponentProps } from "../types";
import {
  advanceFromReferenceCard,
  answerCommitCard,
  commitMatchPerformance,
  createCommitMatchState,
  generateCommitMatchDeck,
  getComboMultiplier,
  getCommitMatchParams,
  type CommitMatchChoice,
  type CommitMatchState,
} from "./score";

const SWIPE_THRESHOLD_PX = 48;
const REFERENCE_AUTO_ADVANCE_MS = 1100;
const FEEDBACK_FLASH_MS = 220;

interface DragState {
  pointerId: number;
  startX: number;
  dx: number;
}

const CommitMatch = ({
  params,
  seed,
  durationMs,
  techKey,
  onFinish,
}: MinigameComponentProps) => {
  const { t } = useTranslation("minigames");
  const reduceMotion = useReducedMotion();

  const difficulty =
    typeof params.difficulty === "number" ? params.difficulty : 1;
  const resolvedParams = useMemo(
    () => getCommitMatchParams(difficulty),
    [difficulty],
  );
  const targetScore =
    typeof params.targetScore === "number"
      ? params.targetScore
      : resolvedParams.targetScore;

  const deck = useMemo(
    () =>
      generateCommitMatchDeck({
        difficulty: resolvedParams.difficulty,
        techKey,
        rng: createSeededRng(seed),
      }),
    [resolvedParams.difficulty, techKey, seed],
  );

  const [state, setState] = useState<CommitMatchState>(() =>
    createCommitMatchState(),
  );
  const stateRef = useRef<CommitMatchState>(state);
  const finishedRef = useRef(false);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [feedback, setFeedback] = useState<"match" | "mismatch" | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Reset state if seed/deck changes.
  useEffect(() => {
    const initial = createCommitMatchState();
    stateRef.current = initial;
    finishedRef.current = false;
    setState(initial);
    setDrag(null);
    setFeedback(null);
  }, [deck]);

  // Round timer: finish once when durationMs elapses.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const current = stateRef.current;
      onFinish(commitMatchPerformance(current.score, targetScore), {
        counters: {
          commitsMatched: current.correctCount,
          ...(current.bestCombo >= 20 ? { commitCombo20: 1 } : {}),
        },
      });
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [durationMs, onFinish, targetScore]);

  // Auto-advance from the initial reference card (index 0) after a short beat.
  useEffect(() => {
    if (state.index !== 0) return;
    const timer = window.setTimeout(() => {
      setState((prev) => advanceFromReferenceCard(prev));
    }, REFERENCE_AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [state.index]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const triggerFeedback = useCallback((kind: "match" | "mismatch") => {
    setFeedback(kind);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
    }, FEEDBACK_FLASH_MS);
    emitFeedback([
      {
        type: "minigameAction",
        minigameId: "commitMatch",
        action: kind,
      },
    ]);
  }, []);

  const handleChoice = useCallback(
    (choice: CommitMatchChoice) => {
      if (finishedRef.current) return;
      if (stateRef.current.index === 0) {
        const next = advanceFromReferenceCard(stateRef.current);
        stateRef.current = next;
        setState(next);
        return;
      }

      const outcome = answerCommitCard(stateRef.current, deck, choice);
      stateRef.current = outcome.state;
      setState(outcome.state);
      triggerFeedback(outcome.correct ? "match" : "mismatch");
    },
    [deck, triggerFeedback],
  );

  // Keyboard support: ArrowLeft = Different, ArrowRight = Same.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (finishedRef.current) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handleChoice("different");
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        handleChoice("same");
      } else if (
        (event.key === "Enter" || event.key === " ") &&
        stateRef.current.index === 0
      ) {
        event.preventDefault();
        const next = advanceFromReferenceCard(stateRef.current);
        stateRef.current = next;
        setState(next);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleChoice]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (finishedRef.current) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      pointerId: event.pointerId,
      startX: event.clientX,
      dx: 0,
    });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    setDrag({ ...drag, dx });
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const dx = drag.dx;
    setDrag(null);
    if (cancelled) return;

    if (stateRef.current.index === 0) {
      const next = advanceFromReferenceCard(stateRef.current);
      stateRef.current = next;
      setState(next);
      return;
    }

    if (dx >= SWIPE_THRESHOLD_PX) {
      handleChoice("same");
    } else if (dx <= -SWIPE_THRESHOLD_PX) {
      handleChoice("different");
    }
  };

  const currentCard = deck[state.index] ?? deck[0];
  const isReference = state.index === 0;
  const multiplier = getComboMultiplier(state.comboStreak);
  const dragDx = drag ? Math.max(-120, Math.min(120, drag.dx)) : 0;
  const dragDirection =
    dragDx >= SWIPE_THRESHOLD_PX
      ? "same"
      : dragDx <= -SWIPE_THRESHOLD_PX
        ? "different"
        : null;

  const cardBorderClass =
    feedback === "match" || dragDirection === "same"
      ? "border-success"
      : feedback === "mismatch" || dragDirection === "different"
        ? "border-error"
        : "border-border";

  const cardTransform = reduceMotion
    ? undefined
    : feedback === "mismatch"
      ? "translateX(6px)"
      : dragDx !== 0
        ? `translateX(${dragDx}px) rotate(${(dragDx / 18).toFixed(1)}deg)`
        : undefined;

  return (
    <div
      className="flex w-full max-w-md flex-col gap-3 select-none"
      aria-label={t("commitMatch.boardLabel")}
    >
      {/* HUD */}
      <div className="bg-surface border-border flex items-center justify-between gap-2 rounded-[var(--radius-card)] border px-3 py-2 font-mono text-xs">
        <div className="flex items-center gap-2">
          <span className="text-text-muted">{t("commitMatch.scoreLabel")}</span>
          <span className="text-text text-sm font-bold">
            {state.score}
            <span className="text-text-muted font-normal"> / {targetScore}</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Flame
            className={`h-4 w-4 ${multiplier > 1 ? "text-primary" : "text-text-muted"}`}
            aria-hidden="true"
          />
          <span
            className={`font-bold ${multiplier > 1 ? "text-primary" : "text-text-muted"}`}
          >
            {t("commitMatch.combo", { multiplier })}
          </span>
        </div>
      </div>

      {/* Swipeable Commit Card Stage */}
      <div
        className="touch-none overscroll-none relative flex min-h-[210px] w-full items-center justify-center overflow-hidden rounded-[var(--radius-card)] border border-dashed border-border bg-background/60 p-4"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e, false)}
        onPointerCancel={(e) => finishDrag(e, true)}
      >
        {/* Directional swipe badges */}
        {!isReference && (
          <>
            <span
              className={`pointer-events-none absolute top-3 left-3 rounded-[var(--radius-pill)] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase transition-opacity ${
                dragDirection === "different"
                  ? "border-error bg-error/15 text-error opacity-100"
                  : "border-border text-text-muted opacity-50"
              }`}
              aria-hidden="true"
            >
              ← {t("commitMatch.different")}
            </span>
            <span
              className={`pointer-events-none absolute top-3 right-3 rounded-[var(--radius-pill)] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase transition-opacity ${
                dragDirection === "same"
                  ? "border-success bg-success/15 text-success opacity-100"
                  : "border-border text-text-muted opacity-50"
              }`}
              aria-hidden="true"
            >
              {t("commitMatch.same")} →
            </span>
          </>
        )}

        {/* Commit Card */}
        <div
          className={`ui-card bg-surface relative flex w-full max-w-[240px] flex-col items-center justify-between gap-3 rounded-[var(--radius-card)] border-2 p-4 shadow-sm transition-colors ${cardBorderClass}`}
          style={{
            transform: cardTransform,
            transition: drag
              ? "border-color 120ms ease"
              : reduceMotion
                ? "border-color 120ms ease"
                : "transform 140ms ease, border-color 120ms ease",
          }}
        >
          {/* Commit header */}
          <div className="text-text-muted flex w-full items-center justify-between font-mono text-[11px]">
            <span className="inline-flex items-center gap-1">
              <GitCommitHorizontal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{currentCard.commitHash}</span>
            </span>
            <span>#{String(state.index + 1).padStart(2, "0")}</span>
          </div>

          {/* Original dev-themed symbol art */}
          <div className="relative flex h-24 w-full items-center justify-center rounded-[var(--radius-button)] border border-border bg-background/80 px-3">
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full text-border"
              viewBox="0 0 200 96"
              fill="none"
              aria-hidden="true"
            >
              <path d="M12 18V10H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M188 18V10H180" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M12 78V86H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M188 78V86H180" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span
              className="text-text font-mono text-4xl font-bold tracking-tight"
              data-testid="commit-match-symbol"
            >
              {currentCard.symbol}
            </span>
          </div>

          {/* Footer status */}
          <div className="text-text-muted w-full text-center font-mono text-[11px]">
            {isReference
              ? t("commitMatch.memoriseHint")
              : t("commitMatch.compareHint")}
          </div>
        </div>
      </div>

      {/* Accessible Mouse / Touch Controls */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleChoice("different")}
          disabled={isReference}
          className="border-border bg-surface text-text hover:border-error hover:text-error active:scale-[0.98] disabled:opacity-50 flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 px-3 py-2 font-mono text-sm font-bold transition-colors"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t("commitMatch.different")}</span>
        </button>
        <button
          type="button"
          onClick={() => handleChoice("same")}
          disabled={isReference}
          className="border-border bg-surface text-text hover:border-success hover:text-success active:scale-[0.98] disabled:opacity-50 flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 px-3 py-2 font-mono text-sm font-bold transition-colors"
        >
          <span>{t("commitMatch.same")}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default CommitMatch;
