import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { generateWordRainDecoy } from "../../../data/codeVocabulary";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import { useGameStore } from "../../../store/useGameStore";
import { useReducedMotion } from "../../motion/useReducedMotion";
import type { MinigameComponentProps } from "../types";
import {
  applyTypeKeystroke,
  matchPrefixCandidates,
  pickSpawnLane,
  pickWordForTier,
  resolveWordRainParams,
  staggeredSpeedPerMs,
  WORD_RAIN_LANES,
  wordRainTapPerformance,
  wordRainTypePerformance,
  type FallingWord,
  type WordRainMode,
} from "./score";

function detectInitialMode(setting: "auto" | "type" | "tap"): WordRainMode {
  if (setting === "type" || setting === "tap") return setting;
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  ) {
    return "tap";
  }
  return "type";
}

const LANE_LEFT_PERCENT = [12, 37, 63, 88] as const;

const WordRain = ({
  params,
  seed,
  durationMs,
  techKey,
  onFinish,
}: MinigameComponentProps) => {
  const { t } = useTranslation("minigames");
  const reduceMotion = useReducedMotion();
  const modeSetting = useGameStore((s) => s.settings.wordRainInputMode);

  const tierParams = useMemo(() => resolveWordRainParams(params), [params]);
  const tier = tierParams.tier;
  const variantStyle =
    typeof params.variantStyle === "string" ? params.variantStyle : null;
  const isDownpour = variantStyle === "downpour";
  const isPolyglotPack = variantStyle === "polyglotPack" || tierParams.polyglot;

  const [mode, setMode] = useState<WordRainMode>(() =>
    detectInitialMode(modeSetting),
  );
  const modeRef = useRef<WordRainMode>(mode);

  const [words, setWords] = useState<FallingWord[]>([]);
  const [buffer, setBuffer] = useState("");
  const [cracks, setCracks] = useState(0);
  const [clearedCount, setClearedCount] = useState(0);
  const [lockedUntilMs, setLockedUntilMs] = useState(0);
  const [flashError, setFlashError] = useState(false);

  const wordsRef = useRef<FallingWord[]>([]);
  const bufferRef = useRef("");
  const lockedUntilRef = useRef(0);
  const finishedRef = useRef(false);
  const nextWordIdRef = useRef(1);
  const rngRef = useRef<() => number>(createSeededRng(seed));

  // Score counters (both modes tracked cleanly)
  const statsRef = useRef({
    typeSpawned: 0,
    typeCleared: 0,
    correctKeystrokes: 0,
    totalKeystrokes: 0,
    tapValidSpawned: 0,
    tapValidCleared: 0,
    tapDecoySpawned: 0,
    tapWrongTaps: 0,
  });

  const finishRound = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;

    const s = statsRef.current;
    const activeMode = modeRef.current;
    const performance =
      activeMode === "type"
        ? wordRainTypePerformance({
            cleared: s.typeCleared,
            spawned: s.typeSpawned,
            correctKeystrokes: s.correctKeystrokes,
            totalKeystrokes: s.totalKeystrokes,
          })
        : wordRainTapPerformance({
            validCleared: s.tapValidCleared,
            validSpawned: s.tapValidSpawned,
            wrongTaps: s.tapWrongTaps,
            decoySpawned: s.tapDecoySpawned,
          });

    const totalCleared =
      activeMode === "type" ? s.typeCleared : s.tapValidCleared;
    const counters: Record<string, number> = {
      wordRainRounds: 1,
      wordRainWordsCleared: totalCleared,
    };
    if (techKey) {
      counters[`wordRainTechRounds_${techKey}`] = 1;
      counters[`wordRainTechWords_${techKey}`] = totalCleared;
    }

    onFinish(performance, { modeKey: activeMode, counters });
  }, [onFinish, techKey]);

  const spawnWord = useCallback(
    (nowMs: number) => {
      const currentMode = modeRef.current;
      const maxConcurrent =
        currentMode === "type"
          ? tierParams.typeMaxConcurrent
          : tierParams.tapMaxConcurrent;
      if (wordsRef.current.length >= maxConcurrent) return;

      const rng = rngRef.current;
      const activeTexts = new Set(wordsRef.current.map((w) => w.text));
      const isDecoy =
        currentMode === "tap" && rng() < tierParams.tapDecoyRatio;

      let text: string;
      if (isDecoy) {
        text = generateWordRainDecoy(techKey, tier, rng, {
          polyglot: tierParams.polyglot,
        }).text;
        statsRef.current.tapDecoySpawned += 1;
      } else {
        text = pickWordForTier(
          techKey,
          tier,
          rng,
          activeTexts,
          tierParams.polyglot,
        );
        if (currentMode === "type") {
          statsRef.current.typeSpawned += 1;
        } else {
          statsRef.current.tapValidSpawned += 1;
        }
      }

      const baseFallMs =
        currentMode === "type"
          ? tierParams.typeFallDurationMs
          : tierParams.tapFallDurationMs;
      const word: FallingWord = {
        id: nextWordIdRef.current++,
        text,
        isDecoy,
        lane: pickSpawnLane(wordsRef.current, rng),
        y: 0,
        speedPerMs: staggeredSpeedPerMs(baseFallMs, rng),
        spawnedAtMs: nowMs,
      };

      wordsRef.current = [...wordsRef.current, word];
      setWords(wordsRef.current);
    },
    [techKey, tier, tierParams],
  );

  // Main animation & spawn loop
  useEffect(() => {
    const startMs = performance.now();
    let lastFrameMs = startMs;
    let lastSpawnMs = startMs - 9999; // spawn immediately at round start
    let rafId = 0;

    const tick = (nowMs: number) => {
      if (finishedRef.current) return;

      const elapsed = nowMs - startMs;
      if (elapsed >= durationMs) {
        finishRound();
        return;
      }

      const dt = Math.min(100, Math.max(0, nowMs - lastFrameMs));
      lastFrameMs = nowMs;

      const spawnInterval =
        modeRef.current === "type"
          ? tierParams.typeSpawnIntervalMs
          : tierParams.tapSpawnIntervalMs;

      if (nowMs - lastSpawnMs >= spawnInterval) {
        lastSpawnMs = nowMs;
        spawnWord(nowMs);
      }

      let landedValid = 0;
      const survivors: FallingWord[] = [];
      for (const word of wordsRef.current) {
        const nextY = word.y + word.speedPerMs * dt;
        if (nextY >= 1) {
          if (!word.isDecoy) landedValid += 1;
        } else {
          survivors.push({ ...word, y: nextY });
        }
      }

      if (landedValid > 0) {
        setCracks((c) => c + landedValid);
      }
      wordsRef.current = survivors;
      setWords(survivors);

      // Clear expired lock state
      if (lockedUntilRef.current > 0 && nowMs >= lockedUntilRef.current) {
        lockedUntilRef.current = 0;
        setLockedUntilMs(0);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [durationMs, finishRound, spawnWord, tierParams]);

  // Physical keyboard handler (also switches a touch round to Type mode)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (finishedRef.current) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape") return; // Let FocusedSessionHost handle Escape

      const isPrintable = event.key.length === 1;
      const isBackspace = event.key === "Backspace";
      if (!isPrintable && !isBackspace) return;

      event.preventDefault();

      // A physical keystroke switches a Word Catch round into Type mode.
      if (modeRef.current === "tap" && isPrintable) {
        modeRef.current = "type";
        setMode("type");
        lockedUntilRef.current = 0;
        setLockedUntilMs(0);
        // Remove active decoys and transfer remaining valid words to Type counts.
        const validOnly = wordsRef.current.filter((w) => !w.isDecoy);
        wordsRef.current = validOnly;
        setWords(validOnly);
        statsRef.current.typeSpawned += validOnly.length;
      }

      if (modeRef.current !== "type") return;

      const result = applyTypeKeystroke(
        wordsRef.current,
        bufferRef.current,
        event.key,
      );

      if (result.countedKeystroke) {
        statsRef.current.totalKeystrokes += 1;
        if (result.correct) {
          statsRef.current.correctKeystrokes += 1;
        } else {
          setFlashError(true);
          window.setTimeout(() => setFlashError(false), 180);
        }
      }

      bufferRef.current = result.nextBuffer;
      setBuffer(result.nextBuffer);

      if (result.completedWordId !== null) {
        wordsRef.current = wordsRef.current.filter(
          (w) => w.id !== result.completedWordId,
        );
        setWords(wordsRef.current);
        statsRef.current.typeCleared += 1;
        setClearedCount((c) => c + 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleWordTap = (word: FallingWord) => {
    if (finishedRef.current || modeRef.current !== "tap") return;
    const now = performance.now();
    if (now < lockedUntilRef.current) return;

    wordsRef.current = wordsRef.current.filter((w) => w.id !== word.id);
    setWords(wordsRef.current);

    if (word.isDecoy) {
      statsRef.current.tapWrongTaps += 1;
      setCracks((c) => c + 1);
      const until = now + tierParams.wrongTapLockMs;
      lockedUntilRef.current = until;
      setLockedUntilMs(until);
      setFlashError(true);
      window.setTimeout(() => setFlashError(false), 220);
    } else {
      statsRef.current.tapValidCleared += 1;
      setClearedCount((c) => c + 1);
    }
  };

  const match =
    mode === "type"
      ? matchPrefixCandidates(words, buffer)
      : { matchingIds: [], targetId: null, completedId: null };
  const matchingSet = new Set(match.matchingIds);
  const isLocked = lockedUntilMs > 0;

  return (
    <div className="flex w-full flex-col gap-3 select-none">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <div className="flex items-center gap-2">
          <span className="text-text-muted uppercase tracking-wider">
            {mode === "type" ? t("wordRain.modeType") : t("wordRain.modeTap")}
          </span>
          {isDownpour && (
            <span className="bg-error/20 text-error border-error rounded-[var(--radius-pill)] border px-2 py-0.5 text-[10px] font-bold uppercase">
              {t("wordRain.variants.downpour")}
            </span>
          )}
          {isPolyglotPack && (
            <span className="bg-secondary/20 text-secondary border-secondary rounded-[var(--radius-pill)] border px-2 py-0.5 text-[10px] font-bold uppercase">
              {t("wordRain.variants.polyglotPack")}
            </span>
          )}
        </div>
        <span className="font-mono">
          {t("wordRain.cleared", { count: clearedCount })}
        </span>
      </div>

      {/* Playfield */}
      <div
        className={`ui-card relative h-72 w-full overflow-hidden border touch-none sm:h-80 ${
          flashError && !reduceMotion
            ? "border-error"
            : isLocked
              ? "border-warning"
              : "border-border"
        } bg-surface`}
        aria-label={t("wordRain.playfieldLabel")}
      >
        {/* Subtle lane guides */}
        <div
          className="pointer-events-none absolute inset-0 grid opacity-15"
          style={{
            gridTemplateColumns: `repeat(${WORD_RAIN_LANES}, minmax(0, 1fr))`,
          }}
          aria-hidden="true"
        >
          {Array.from({ length: WORD_RAIN_LANES }).map((_, idx) => (
            <div
              key={idx}
              className={idx > 0 ? "border-border border-l border-dashed" : ""}
            />
          ))}
        </div>

        {/* Falling words */}
        {words.map((word) => {
          const isMatch = matchingSet.has(word.id);
          const isTarget = match.targetId === word.id;
          const prefixLen = isMatch ? buffer.length : 0;
          const leftPct = LANE_LEFT_PERCENT[word.lane % WORD_RAIN_LANES];
          const topPct = Math.min(86, Math.max(2, word.y * 86));

          const chipClass =
            mode === "tap"
              ? `ui-card border-border bg-background text-text hover:border-primary active:scale-95 cursor-pointer touch-manipulation rounded-md border px-2.5 py-1.5 font-mono text-xs font-bold shadow-sm transition-transform sm:text-sm ${
                  isLocked ? "opacity-50" : ""
                }`
              : `ui-card rounded-md border px-2.5 py-1 font-mono text-xs font-bold shadow-sm sm:text-sm ${
                  isTarget
                    ? "border-primary bg-primary/15 text-text ring-primary ring-1"
                    : isMatch
                      ? "border-primary/70 bg-background text-text"
                      : "border-border bg-background text-text"
                }`;

          if (mode === "tap") {
            return (
              <button
                key={word.id}
                type="button"
                disabled={isLocked}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleWordTap(word);
                }}
                className={`absolute -translate-x-1/2 whitespace-nowrap ${chipClass}`}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              >
                {word.text}
              </button>
            );
          }

          return (
            <div
              key={word.id}
              className={`pointer-events-none absolute -translate-x-1/2 whitespace-nowrap ${chipClass}`}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            >
              {prefixLen > 0 ? (
                <>
                  <span className="text-primary underline decoration-2">
                    {word.text.slice(0, prefixLen)}
                  </span>
                  <span>{word.text.slice(prefixLen)}</span>
                </>
              ) : (
                word.text
              )}
            </div>
          );
        })}

        {/* Floor & build-error cracks */}
        <div
          className={`absolute inset-x-0 bottom-0 flex h-6 items-center justify-between border-t px-3 text-[11px] font-mono ${
            cracks > 0
              ? "border-error/60 bg-error/10 text-error"
              : "border-border bg-background/60 text-text-muted"
          }`}
        >
          <span>
            {cracks > 0
              ? t("wordRain.floorCracks", { count: cracks })
              : t("wordRain.floorClean")}
          </span>
          {isLocked && (
            <span className="text-warning font-bold">
              {t("wordRain.locked")}
            </span>
          )}
        </div>
      </div>

      {/* Bottom status / typed buffer */}
      {mode === "type" ? (
        <div
          className={`ui-card flex h-10 items-center justify-between border px-3 font-mono text-sm ${
            flashError ? "border-error text-error" : "border-border bg-surface"
          }`}
          aria-live="polite"
        >
          <span className="text-text-muted text-xs">{">"}</span>
          <span className="flex-1 px-2 font-bold">
            {buffer || (
              <span className="text-text-muted font-normal">
                {t("wordRain.typePlaceholder")}
              </span>
            )}
          </span>
        </div>
      ) : (
        <p className="text-text-muted text-center text-xs">
          {t("wordRain.tapHint")}
        </p>
      )}
    </div>
  );
};

export default WordRain;
