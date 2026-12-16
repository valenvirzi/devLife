import { useEffect, useMemo, useRef, useState } from "react";
import { Bug, Sparkles, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { emitFeedback } from "../../../feedback/feedbackBus";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import { useReducedMotion } from "../../motion/useReducedMotion";
import type { MinigameComponentProps } from "../types";
import {
  createBugSquashState,
  isBugSquashOver,
  resolveBugSquashConfig,
  stepBugSquash,
  tapBugSquashEntity,
  type BugSquashEvent,
  type BugSquashState,
} from "./engine";
import { bugSquashPerformance } from "./score";

interface CodeToken {
  text: string;
  tone: "keyword" | "fn" | "string" | "muted" | "plain";
}

const CODE_LINES: readonly (readonly CodeToken[])[] = [
  [
    { text: "async ", tone: "keyword" },
    { text: "function ", tone: "keyword" },
    { text: "shipTask", tone: "fn" },
    { text: "(pr) {", tone: "plain" },
  ],
  [
    { text: "  const ", tone: "keyword" },
    { text: "diff = ", tone: "plain" },
    { text: "parsePatch", tone: "fn" },
    { text: "(pr);", tone: "plain" },
  ],
  [
    { text: "  if ", tone: "keyword" },
    { text: "(!diff.ok) ", tone: "plain" },
    { text: "return ", tone: "keyword" },
    { text: "retry();", tone: "fn" },
  ],
  [
    { text: "  await ", tone: "keyword" },
    { text: "runTests", tone: "fn" },
    { text: "({ fast: ", tone: "plain" },
    { text: "true", tone: "keyword" },
    { text: " });", tone: "plain" },
  ],
  [
    { text: "  const ", tone: "keyword" },
    { text: "tag = ", tone: "plain" },
    { text: '"v1.0.0"', tone: "string" },
    { text: ";", tone: "plain" },
  ],
  [
    { text: "  // ", tone: "muted" },
    { text: "keep prod green", tone: "muted" },
  ],
  [
    { text: "  return ", tone: "keyword" },
    { text: "deploy", tone: "fn" },
    { text: "(tag, diff);", tone: "plain" },
  ],
  [{ text: "}", tone: "plain" }],
];

const TOKEN_CLASS: Record<CodeToken["tone"], string> = {
  keyword: "text-secondary",
  fn: "text-primary",
  string: "text-success",
  muted: "text-text-muted italic",
  plain: "text-text/80",
};

function emitEvents(events: readonly BugSquashEvent[]): void {
  if (events.length === 0) return;
  emitFeedback(
    events.map((action) => ({
      type: "minigameAction" as const,
      minigameId: "bugSquash",
      action,
    })),
  );
}

const BugSquash = ({
  params,
  seed,
  durationMs,
  onFinish,
}: MinigameComponentProps) => {
  const { t } = useTranslation("minigames");
  const reduceMotion = useReducedMotion();

  const variantStyle =
    typeof params.variantStyle === "string" ? params.variantStyle : null;
  const isNightShift = variantStyle === "nightShift";
  const isProdOutage = variantStyle === "prodOutage";

  const config = useMemo(
    () => resolveBugSquashConfig(params, durationMs),
    [params, durationMs],
  );

  const rngRef = useRef<() => number>(createSeededRng(seed));
  const stateRef = useRef<BugSquashState>(createBugSquashState(config));
  const finishedRef = useRef(false);
  const [boardState, setBoardState] = useState<BugSquashState>(
    () => stateRef.current,
  );

  useEffect(() => {
    rngRef.current = createSeededRng(seed);
    stateRef.current = createBugSquashState(config);
    finishedRef.current = false;
    setBoardState(stateRef.current);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const dtMs = Math.min(50, Math.max(0, now - lastTime));
      lastTime = now;

      const { state: next, events } = stepBugSquash(
        stateRef.current,
        dtMs,
        rngRef.current,
      );
      stateRef.current = next;
      emitEvents(events);
      setBoardState(next);

      if (isBugSquashOver(next)) {
        finishedRef.current = true;
        const performanceScore = bugSquashPerformance({
          squashed: next.squashed,
          wrongTaps: next.wrongTaps,
          spawned: next.spawnedBugs,
        });
        onFinish(performanceScore, { counters: { bugsSquashed: next.squashed } });
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [config, seed, onFinish]);

  const handleEntityPointerDown = (
    entityId: number,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (finishedRef.current) return;
    const { state: next, events } = tapBugSquashEntity(
      stateRef.current,
      entityId,
    );
    stateRef.current = next;
    emitEvents(events);
    setBoardState(next);
  };

  const isNudging =
    !reduceMotion &&
    boardState.lastWrongTapMs !== null &&
    boardState.elapsedMs - boardState.lastWrongTapMs < 220;

  const visibleLines = CODE_LINES.slice(0, boardState.config.lines);

  return (
    <div className="flex w-full touch-none flex-col gap-3 select-none">
      {/* Compact HUD */}
      <div className="flex items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-3">
          <span className="text-success font-bold">
            {t("bugSquash.squashed", { count: boardState.squashed })}
          </span>
          <span className="text-error">
            {t("bugSquash.escaped", { count: boardState.escapedBugs })}
          </span>
          {boardState.wrongTaps > 0 && (
            <span className="text-warning">
              {t("bugSquash.wrongTaps", { count: boardState.wrongTaps })}
            </span>
          )}
        </div>
        {isProdOutage && (
          <span className="bg-error/20 text-error border-error rounded-[var(--radius-pill)] border px-2 py-0.5 text-[10px] font-bold uppercase">
            {t("bugSquash.variants.prodOutage")}
          </span>
        )}
        {isNightShift && (
          <span className="bg-secondary/20 text-secondary border-secondary rounded-[var(--radius-pill)] border px-2 py-0.5 text-[10px] font-bold uppercase">
            {t("bugSquash.variants.nightShift")}
          </span>
        )}
      </div>

      {/* Code editor board */}
      <div
        role="region"
        aria-label={t("bugSquash.boardLabel")}
        className={`relative overflow-hidden rounded-[var(--radius-card)] border-[length:var(--border-width-strong)] border-border shadow-[var(--shadow-card)] transition-transform duration-100 ${
          isNightShift ? "bg-background" : "bg-surface"
        } ${isNudging ? "translate-x-1.5 border-warning" : ""}`}
      >
        {/* Editor title bar */}
        <div className="border-border bg-background/60 flex items-center justify-between border-b px-3 py-1.5 font-mono text-[11px]">
          <span className="text-text-muted">main.ts</span>
          <span className="text-text-muted">{t("bugSquash.editorHint")}</span>
        </div>

        {/* Code lines */}
        <div className="divide-border/40 flex flex-col divide-y">
          {visibleLines.map((tokens, lineIndex) => {
            const isAlert =
              (boardState.lineAlertUntilMs[lineIndex] ?? 0) >
              boardState.elapsedMs;
            const lineEntities = boardState.entities.filter(
              (entity) => entity.line === lineIndex,
            );

            return (
              <div
                key={lineIndex}
                className={`relative flex h-11 items-center overflow-hidden transition-colors duration-150 ${
                  isAlert ? "bg-error/20" : ""
                }`}
              >
                {/* Gutter */}
                <span
                  className={`border-border/50 flex h-full w-8 shrink-0 items-center justify-center border-r font-mono text-[11px] ${
                    isAlert
                      ? "bg-error/30 text-error font-bold"
                      : "text-text-muted"
                  }`}
                >
                  {lineIndex + 1}
                </span>

                {/* Syntax-coloured code text */}
                <div className="pointer-events-none flex-1 truncate px-2.5 font-mono text-xs opacity-70">
                  {tokens.map((token, tokenIdx) => (
                    <span key={tokenIdx} className={TOKEN_CLASS[token.tone]}>
                      {token.text}
                    </span>
                  ))}
                </div>

                {/* Entities crawling along this line */}
                <div className="pointer-events-none absolute inset-y-0 right-1 left-8">
                  {lineEntities.map((entity) => {
                    const leftPercent = Math.min(92, Math.max(0, entity.x * 92));
                    const isBug = entity.kind === "bug";
                    const isResolved = entity.status !== "crawling";

                    return (
                      <button
                        key={entity.id}
                        type="button"
                        disabled={isResolved}
                        aria-label={
                          isBug
                            ? t("bugSquash.bugLabel")
                            : t("bugSquash.featureLabel")
                        }
                        onPointerDown={(event) =>
                          handleEntityPointerDown(entity.id, event)
                        }
                        style={{ left: `${leftPercent}%` }}
                        className={`pointer-events-auto absolute top-1/2 flex h-11 min-w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--radius-button)] px-1.5 focus-visible:outline-2 focus-visible:outline-offset-1 ${
                          isResolved
                            ? reduceMotion
                              ? "opacity-40"
                              : "scale-125 opacity-0 transition-all duration-300"
                            : "active:scale-90"
                        }`}
                      >
                        {isBug ? (
                          <span
                            className={`flex items-center justify-center rounded-[var(--radius-pill)] border-[length:var(--border-width-strong)] p-1.5 shadow-[var(--shadow-button)] ${
                              entity.status === "squashed"
                                ? "border-success bg-success/25 text-success"
                                : isNightShift
                                  ? "border-error bg-error/25 text-error shadow-[0_0_12px_var(--color-error)]"
                                  : "border-error bg-surface text-error"
                            }`}
                          >
                            {entity.status === "squashed" ? (
                              <X className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Bug className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                        ) : (
                          <span
                            className={`flex items-center gap-1 rounded-[var(--radius-pill)] border-[length:var(--border-width-strong)] px-2 py-1 font-mono text-[10px] font-bold shadow-[var(--shadow-button)] ${
                              entity.status === "tapped"
                                ? "border-warning bg-warning/25 text-warning"
                                : "border-accent bg-surface text-accent"
                            }`}
                          >
                            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="whitespace-nowrap">
                              {t("bugSquash.featureChip")}
                            </span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BugSquash;
