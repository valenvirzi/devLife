import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { emitFeedback } from "../../../feedback/feedbackBus";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import { useReducedMotion } from "../../motion/useReducedMotion";
import type { MinigameComponentProps } from "../types";
import { SpotIcon } from "./Icons";
import {
  createSpotTheBugState,
  isSpotTheBugOver,
  resolveSpotTheBugConfig,
  stepSpotTheBug,
  tapSpotTheBugItem,
  type SpotTheBugEvent,
  type SpotTheBugState,
} from "./engine";
import { spotTheBugPerformance } from "./score";

function emitEvents(events: readonly SpotTheBugEvent[]): void {
  if (events.length === 0) return;
  emitFeedback(
    events.map((action) => ({
      type: "minigameAction" as const,
      minigameId: "spotTheBug",
      action,
    })),
  );
}

const SpotTheBug = ({
  params,
  seed,
  durationMs,
  onFinish,
}: MinigameComponentProps) => {
  const { t } = useTranslation("minigames");
  const reduceMotion = useReducedMotion();

  const config = useMemo(
    () => resolveSpotTheBugConfig(params, durationMs),
    [params, durationMs],
  );

  const rngRef = useRef<() => number>(createSeededRng(seed));
  const stateRef = useRef<SpotTheBugState | null>(null);
  const finishedRef = useRef(false);

  const [boardState, setBoardState] = useState<SpotTheBugState>(() => {
    const initialRng = createSeededRng(seed);
    rngRef.current = initialRng;
    const initial = createSpotTheBugState(config, initialRng);
    stateRef.current = initial;
    return initial;
  });

  useEffect(() => {
    const rng = createSeededRng(seed);
    rngRef.current = rng;
    const initial = createSpotTheBugState(config, rng);
    stateRef.current = initial;
    finishedRef.current = false;
    setBoardState(initial);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (finishedRef.current || !stateRef.current) return;
      const dtMs = Math.min(50, Math.max(0, now - lastTime));
      lastTime = now;

      const next = stepSpotTheBug(stateRef.current, dtMs);
      stateRef.current = next;
      setBoardState(next);

      if (isSpotTheBugOver(next)) {
        finishedRef.current = true;
        const performanceScore = spotTheBugPerformance({
          bugsFound: next.bugsFound,
          targetBugs: next.config.targetBugs,
        });
        onFinish(performanceScore, {
          counters: {
            bugsSpotted: next.bugsFound,
            ...(next.bugsFound >= 7 ? { spotBugsBigRound: 1 } : {}),
          },
        });
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [config, seed, onFinish]);

  const handleSelectItem = (itemId: number) => {
    if (finishedRef.current || !stateRef.current) return;
    const { state: next, events } = tapSpotTheBugItem(
      stateRef.current,
      itemId,
      rngRef.current,
    );
    stateRef.current = next;
    emitEvents(events);
    setBoardState(next);

    if (isSpotTheBugOver(next)) {
      finishedRef.current = true;
      const performanceScore = spotTheBugPerformance({
        bugsFound: next.bugsFound,
        targetBugs: next.config.targetBugs,
      });
      onFinish(performanceScore, {
          counters: {
            bugsSpotted: next.bugsFound,
            ...(next.bugsFound >= 7 ? { spotBugsBigRound: 1 } : {}),
          },
        });
    }
  };

  const remainingMs = Math.max(
    0,
    boardState.config.durationMs - boardState.elapsedMs,
  );
  const remainingSec = (remainingMs / 1000).toFixed(1);
  const progressPct = Math.max(
    0,
    Math.min(100, (remainingMs / boardState.config.durationMs) * 100),
  );

  const isWrongFlashing =
    boardState.lastWrongTapMs !== null &&
    boardState.elapsedMs - boardState.lastWrongTapMs < 350;
  const isNudging = !reduceMotion && isWrongFlashing;

  const isFoundFlashing =
    boardState.lastFoundMs !== null &&
    boardState.elapsedMs - boardState.lastFoundMs < 240;

  return (
    <div className="flex w-full touch-none flex-col gap-3 select-none">
      {/* Compact HUD */}
      <div className="flex items-center justify-between gap-2 font-mono text-xs">
        <div className="flex items-center gap-3">
          <span className="text-text-muted">
            {t("spotTheBug.round", { count: boardState.currentRound.round })}
          </span>
          <span className="text-success font-bold">
            {t("spotTheBug.found", {
              count: boardState.bugsFound,
              target: boardState.config.targetBugs,
            })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {isWrongFlashing && (
            <span className="text-error font-bold" role="status">
              {t("spotTheBug.penalty")}
            </span>
          )}
          <span
            className={`font-bold tabular-nums ${
              remainingMs <= 3000 ? "text-error" : "text-text"
            }`}
          >
            {remainingSec}s
          </span>
        </div>
      </div>

      {/* Live timer bar (reflects -1s wrong-tap penalties immediately) */}
      <div
        className="bg-surface border-border h-2 w-full overflow-hidden rounded-[var(--radius-pill)] border"
        aria-hidden="true"
      >
        <div
          className={`h-full transition-[width] duration-75 ${
            isWrongFlashing
              ? "bg-error"
              : remainingMs <= 3000
                ? "bg-warning"
                : "bg-primary"
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Drifting crowd board */}
      <div
        role="region"
        aria-label={t("spotTheBug.boardLabel")}
        className={`bg-surface border-border relative h-[330px] w-full overflow-hidden rounded-[var(--radius-card)] border-[length:var(--border-width-strong)] shadow-[var(--shadow-card)] transition-transform duration-100 ${
          isNudging
            ? "translate-x-1.5 border-error"
            : isFoundFlashing
              ? "border-success"
              : ""
        }`}
      >
        {boardState.currentRound.items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-label={
              item.isBug
                ? t("spotTheBug.bugItemLabel")
                : t("spotTheBug.normalItemLabel")
            }
            onPointerDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
              handleSelectItem(item.id);
            }}
            onClick={(event) => {
              // Handle keyboard activation (Enter/Space has detail === 0) without double-firing pointer taps.
              if (event.detail === 0) {
                handleSelectItem(item.id);
              }
            }}
            style={{
              left: `${item.x * 100}%`,
              top: `${item.y * 100}%`,
              transform: "translate(-50%, -50%)",
            }}
            className="focus-visible:ring-primary absolute flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--radius-button)] transition-transform active:scale-90 focus-visible:ring-2 focus-visible:outline-none"
          >
            <SpotIcon
              pairId={boardState.currentRound.pairId}
              isBug={item.isBug}
              className="h-8 w-8"
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export default SpotTheBug;
