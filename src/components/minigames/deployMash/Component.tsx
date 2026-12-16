import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { CheckCircle2, Rocket, Terminal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { emitFeedback } from "../../../feedback/feedbackBus";
import { useReducedMotion } from "../../motion/useReducedMotion";
import type { MinigameComponentProps } from "../types";
import {
  createDeployMashState,
  deployMashPerformance,
  getDeployMashParams,
  getDeployReleaseMeta,
  registerDeployTap,
  tickDeployMash,
  type DeployMashState,
} from "./score";

const SHIP_CELEBRATION_MS = 750;
const SHIP_CELEBRATION_REDUCED_MS = 250;
const PRESS_PULSE_MS = 90;

const STAGES = [
  { threshold: 0.25, key: "deployMash.stageBuild" },
  { threshold: 0.5, key: "deployMash.stageTest" },
  { threshold: 0.75, key: "deployMash.stageBundle" },
  { threshold: 1, key: "deployMash.stageShip" },
] as const;

const DeployMash = ({
  params,
  seed,
  durationMs,
  assist,
  onFinish,
}: MinigameComponentProps) => {
  const { t } = useTranslation("minigames");
  const reduceMotion = useReducedMotion();

  const difficulty =
    typeof params.difficulty === "number" ? params.difficulty : 1;
  const resolvedParams = useMemo(() => {
    const base = getDeployMashParams(difficulty);
    return {
      ...base,
      target: typeof params.target === "number" ? params.target : base.target,
      drainPerSecond:
        typeof params.drainPerSecond === "number"
          ? params.drainPerSecond
          : base.drainPerSecond,
    };
  }, [difficulty, params.drainPerSecond, params.target]);

  const releaseMeta = useMemo(() => getDeployReleaseMeta(seed), [seed]);

  const [state, setState] = useState<DeployMashState>(() =>
    createDeployMashState(),
  );
  const [isPressed, setIsPressed] = useState(false);
  const [isHoldingAssist, setIsHoldingAssist] = useState(false);

  const stateRef = useRef<DeployMashState>(state);
  const finishedRef = useRef(false);
  const shipTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const assistIntervalRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  const completeRound = useCallback(
    (finalState: DeployMashState) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (assistIntervalRef.current !== null) {
        window.clearInterval(assistIntervalRef.current);
        assistIntervalRef.current = null;
      }
      if (shipTimerRef.current !== null) {
        window.clearTimeout(shipTimerRef.current);
        shipTimerRef.current = null;
      }
      onFinish(
        deployMashPerformance(finalState.peakProgress, resolvedParams.target),
        {
          counters: { deploysMashed: finalState.shipped ? 1 : 0 },
        },
      );
    },
    [onFinish, resolvedParams.target],
  );

  const triggerTap = useCallback(() => {
    if (finishedRef.current || stateRef.current.shipped) return;
    const now = performance.now();
    const outcome = registerDeployTap(stateRef.current, now, resolvedParams);
    stateRef.current = outcome.state;
    setState(outcome.state);

    if (!outcome.accepted) return;

    setIsPressed(true);
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => {
      setIsPressed(false);
    }, PRESS_PULSE_MS);

    if (outcome.justShipped) {
      emitFeedback([
        {
          type: "minigameAction",
          minigameId: "deployMash",
          action: "deployShip",
        },
      ]);
      if (assistIntervalRef.current !== null) {
        window.clearInterval(assistIntervalRef.current);
        assistIntervalRef.current = null;
      }
      setIsHoldingAssist(false);
      const delay = reduceMotion
        ? SHIP_CELEBRATION_REDUCED_MS
        : SHIP_CELEBRATION_MS;
      shipTimerRef.current = window.setTimeout(() => {
        completeRound(stateRef.current);
      }, delay);
    } else {
      emitFeedback([
        {
          type: "minigameAction",
          minigameId: "deployMash",
          action: "deployTap",
        },
      ]);
    }
  }, [completeRound, reduceMotion, resolvedParams]);

  const startAssistHold = useCallback(() => {
    if (!assist.tapAssist || finishedRef.current || stateRef.current.shipped) {
      return;
    }
    if (assistIntervalRef.current !== null) return;
    setIsHoldingAssist(true);
    triggerTap();
    assistIntervalRef.current = window.setInterval(() => {
      triggerTap();
    }, resolvedParams.tapAssistIntervalMs);
  }, [assist.tapAssist, resolvedParams.tapAssistIntervalMs, triggerTap]);

  const stopAssistHold = useCallback(() => {
    if (assistIntervalRef.current !== null) {
      window.clearInterval(assistIntervalRef.current);
      assistIntervalRef.current = null;
    }
    setIsHoldingAssist(false);
    activePointerIdRef.current = null;
  }, []);

  // Round timer: finish when durationMs elapses (unless already shipped).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      completeRound(stateRef.current);
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [completeRound, durationMs]);

  // Continuous bar drain via requestAnimationFrame.
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;
      if (!finishedRef.current && !stateRef.current.shipped) {
        const next = tickDeployMash(stateRef.current, dt, resolvedParams);
        if (next !== stateRef.current) {
          stateRef.current = next;
          setState(next);
        }
      }
      if (!finishedRef.current) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [resolvedParams]);

  // Keyboard support: Space / Enter (non-repeating normally; hold-to-auto-tap with Tap assist).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" && event.code !== "Enter") return;
      event.preventDefault();
      if (assist.tapAssist) {
        if (!event.repeat) startAssistHold();
        return;
      }
      if (event.repeat) return;
      triggerTap();
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space" && event.code !== "Enter") return;
      if (assist.tapAssist) {
        stopAssistHold();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [assist.tapAssist, startAssistHold, stopAssistHold, triggerTap]);

  // Cleanup timers on unmount.
  useEffect(() => {
    return () => {
      if (assistIntervalRef.current !== null) {
        window.clearInterval(assistIntervalRef.current);
      }
      if (shipTimerRef.current !== null) {
        window.clearTimeout(shipTimerRef.current);
      }
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (assist.tapAssist) {
      activePointerIdRef.current = event.pointerId;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported.
      }
      startAssistHold();
      return;
    }
    triggerTap();
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!assist.tapAssist) return;
    if (
      activePointerIdRef.current !== null &&
      event.pointerId !== activePointerIdRef.current
    ) {
      return;
    }
    stopAssistHold();
  };

  const progressRatio = Math.min(
    1,
    Math.max(0, state.progress / resolvedParams.target),
  );
  const peakRatio = Math.min(
    1,
    Math.max(0, state.peakProgress / resolvedParams.target),
  );
  const progressPercent = Math.round(progressRatio * 100);
  const peakPercent = Math.round(peakRatio * 100);

  return (
    <div
      className="flex flex-col gap-4 w-full max-w-md mx-auto touch-none select-none"
      role="region"
      aria-label={t("deployMash.boardLabel")}
      onContextMenu={(event) => event.preventDefault()}
    >
      {/* Release console header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-theme bg-surface-secondary border border-border-primary text-xs">
        <div className="flex items-center gap-1.5 font-mono text-text-primary min-w-0">
          <Terminal className="w-3.5 h-3.5 text-accent-primary shrink-0" />
          <span className="font-semibold truncate">{releaseMeta.versionTag}</span>
          <span className="text-text-muted">#{releaseMeta.commitHash}</span>
        </div>
        <div className="flex items-center gap-3 text-text-secondary shrink-0">
          <span>{t("deployMash.peakLabel", { percent: peakPercent })}</span>
          <span className="font-mono">
            {t("deployMash.tapsLabel", { count: state.acceptedTaps })}
          </span>
        </div>
      </div>

      {/* Deploy progress bar + pipeline stages */}
      <div className="flex flex-col gap-2 p-3 rounded-theme bg-surface-elevated border border-border-primary shadow-theme-sm">
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-text-secondary">
            {t("deployMash.progressLabel")}
          </span>
          <span className="font-mono font-bold text-text-primary">
            {progressPercent}%
          </span>
        </div>

        <div className="relative h-6 w-full rounded-theme bg-surface-secondary border border-border-primary overflow-hidden">
          <div
            className={`h-full transition-[width] duration-75 ${
              state.shipped ? "bg-status-success" : "bg-accent-primary"
            }`}
            style={{ width: `${progressPercent}%` }}
          />
          {peakPercent > 0 && peakPercent < 100 && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-text-primary/70"
              style={{ left: `${peakPercent}%` }}
              aria-hidden="true"
            />
          )}
        </div>

        <div className="grid grid-cols-4 gap-1 text-[11px] font-medium">
          {STAGES.map((stage) => {
            const reached = progressRatio >= stage.threshold || state.shipped;
            return (
              <div
                key={stage.key}
                className={`text-center py-0.5 rounded-theme border transition-colors ${
                  reached
                    ? "bg-status-success/15 border-status-success/40 text-status-success"
                    : "bg-surface-secondary/50 border-border-primary text-text-muted"
                }`}
              >
                {t(stage.key)}
              </div>
            );
          })}
        </div>
      </div>

      {/* Big Deploy button or Ship-it celebration */}
      {state.shipped ? (
        <div
          className={`flex flex-col items-center justify-center gap-2 min-h-[136px] rounded-theme border-2 border-status-success bg-status-success/15 text-status-success p-4 shadow-theme-md ${
            reduceMotion ? "" : "animate-pulse"
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-8 h-8" />
            <span className="text-2xl font-extrabold tracking-wide">
              {t("deployMash.shipped")}
            </span>
          </div>
          <p className="text-xs font-medium text-text-primary">
            {t("deployMash.shippedSub", { version: releaseMeta.versionTag })}
          </p>
        </div>
      ) : (
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
          onContextMenu={(event) => event.preventDefault()}
          style={{
            WebkitTouchCallout: "none",
            WebkitUserSelect: "none",
          }}
          className={`flex flex-col items-center justify-center gap-2 min-h-[136px] w-full rounded-theme border-2 border-border-primary bg-accent-primary text-white font-extrabold tracking-wider shadow-theme-md touch-none select-none cursor-pointer transition-transform ${
            !reduceMotion && (isPressed || isHoldingAssist)
              ? "scale-[0.97]"
              : "scale-100"
          }`}
        >
          <Rocket
            className={`w-9 h-9 ${
              !reduceMotion && (isPressed || isHoldingAssist)
                ? "-translate-y-0.5"
                : ""
            } transition-transform`}
          />
          <span className="text-xl sm:text-2xl">
            {assist.tapAssist
              ? t("deployMash.holdButton")
              : t("deployMash.deployButton")}
          </span>
        </button>
      )}

      <p className="text-center text-xs text-text-muted">
        {assist.tapAssist
          ? t("deployMash.assistHint")
          : t("deployMash.tapHint")}
      </p>
    </div>
  );
};

export default DeployMash;
