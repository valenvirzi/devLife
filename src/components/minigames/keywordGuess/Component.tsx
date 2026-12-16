import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeftRight,
  Check,
  Clock,
  CornerDownLeft,
  Delete,
  Terminal,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { emitFeedback } from "../../../feedback/feedbackBus";
import { createSeededRng } from "../../../gameEngine/minigames/pool";
import { useReducedMotion } from "../../motion/useReducedMotion";
import type { MinigameComponentProps } from "../types";
import {
  KEYWORD_GUESS_MAX_TRIES,
  KEYWORD_GUESS_PRESSURE_THRESHOLD_MS,
  getValidGuessSet,
  keywordGuessPerformance,
  markGuessLetters,
  mergeKeyboardStatus,
  pickKeywordAnswer,
  type EvaluatedGuess,
  type LetterMark,
} from "./score";

const KEYBOARD_ROWS: readonly (readonly string[])[] = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACKSPACE"],
];

const SOLVED_FINISH_DELAY_MS = 650;
const FAILED_FINISH_DELAY_MS = 850;
const NOTICE_DURATION_MS = 1400;

function MarkIcon({ mark, className = "h-2.5 w-2.5" }: { mark: LetterMark; className?: string }) {
  if (mark === "correct") return <Check className={className} aria-hidden="true" />;
  if (mark === "present") return <ArrowLeftRight className={className} aria-hidden="true" />;
  return <X className={className} aria-hidden="true" />;
}

function tileClasses(mark: LetterMark | null, hasLetter: boolean): string {
  if (mark === "correct") {
    return "border-success bg-success/20 text-success";
  }
  if (mark === "present") {
    return "border-warning bg-warning/20 text-warning";
  }
  if (mark === "absent") {
    return "border-border bg-surface text-text-muted opacity-70";
  }
  if (hasLetter) {
    return "border-primary bg-background text-text";
  }
  return "border-border bg-background/60 text-text-muted";
}

function keyClasses(mark: LetterMark | undefined): string {
  if (mark === "correct") {
    return "border-success bg-success/20 text-success";
  }
  if (mark === "present") {
    return "border-warning bg-warning/20 text-warning";
  }
  if (mark === "absent") {
    return "border-border bg-surface/60 text-text-muted opacity-55";
  }
  return "border-border bg-surface text-text hover:border-primary";
}

const KeywordGuess = ({
  seed,
  durationMs,
  techKey,
  onFinish,
}: MinigameComponentProps) => {
  const { t } = useTranslation("minigames");
  const reduceMotion = useReducedMotion();

  const answer = useMemo(
    () => pickKeywordAnswer(techKey, createSeededRng(seed)),
    [techKey, seed],
  );
  const validGuesses = useMemo(
    () => getValidGuessSet(techKey, answer.length),
    [techKey, answer.length],
  );

  const [guesses, setGuesses] = useState<EvaluatedGuess[]>([]);
  const [currentInput, setCurrentInput] = useState("");
  const [status, setStatus] = useState<"playing" | "solved" | "failed">("playing");
  const [notice, setNotice] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [remainingMs, setRemainingMs] = useState(durationMs);

  const startTimeRef = useRef<number>(Date.now());
  const finishedRef = useRef(false);
  const noticeTimerRef = useRef<number | null>(null);
  const finishDelayRef = useRef<number | null>(null);

  const finishOnce = useCallback(
    (solved: boolean, guessesUsed: number, timeLeftMs: number, delayMs: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const performance = keywordGuessPerformance({
        solved,
        guessesUsed,
        remainingMs: timeLeftMs,
      });
      const finishNow = () => {
        onFinish(performance, {
          counters: {
            keywordsGuessed: solved ? 1 : 0,
            ...(solved && guessesUsed <= 2 ? { keywordIn2: 1 } : {}),
          },
        });
      };
      if (delayMs <= 0) {
        finishNow();
      } else {
        finishDelayRef.current = window.setTimeout(finishNow, delayMs);
      }
    },
    [onFinish],
  );

  // Reset if seed or answer changes.
  useEffect(() => {
    startTimeRef.current = Date.now();
    finishedRef.current = false;
    setGuesses([]);
    setCurrentInput("");
    setStatus("playing");
    setNotice(null);
    setRemainingMs(durationMs);
  }, [answer, durationMs]);

  // Countdown tick & round timeout.
  useEffect(() => {
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const left = Math.max(0, durationMs - elapsed);
      setRemainingMs(left);
      if (left <= 0 && !finishedRef.current) {
        setStatus("failed");
        finishOnce(false, KEYWORD_GUESS_MAX_TRIES, 0, FAILED_FINISH_DELAY_MS);
      }
    }, 200);

    return () => window.clearInterval(interval);
  }, [durationMs, finishOnce]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (finishDelayRef.current !== null) window.clearTimeout(finishDelayRef.current);
    };
  }, []);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, NOTICE_DURATION_MS);
  }, []);

  const handleKey = useCallback(
    (key: string) => {
      if (status !== "playing" || finishedRef.current) return;

      if (key === "BACKSPACE") {
        setCurrentInput((prev) => prev.slice(0, -1));
        return;
      }

      if (key === "ENTER") {
        if (currentInput.length < answer.length) {
          setShakeTick((n) => n + 1);
          showNotice(t("keywordGuess.tooShort", { count: answer.length }));
          emitFeedback([
            {
              type: "minigameAction",
              minigameId: "keywordGuess",
              action: "wrongTap",
            },
          ]);
          return;
        }

        if (!validGuesses.has(currentInput)) {
          setShakeTick((n) => n + 1);
          showNotice(t("keywordGuess.invalidWord"));
          emitFeedback([
            {
              type: "minigameAction",
              minigameId: "keywordGuess",
              action: "wrongTap",
            },
          ]);
          return;
        }

        const marks = markGuessLetters(answer, currentInput);
        const nextGuesses: EvaluatedGuess[] = [
          ...guesses,
          { word: currentInput, marks },
        ];
        const solved = currentInput === answer;
        const timeLeft = Math.max(0, durationMs - (Date.now() - startTimeRef.current));

        setGuesses(nextGuesses);
        setCurrentInput("");
        setNotice(null);

        if (solved) {
          setStatus("solved");
          emitFeedback([
            {
              type: "minigameAction",
              minigameId: "keywordGuess",
              action: "match",
            },
          ]);
          finishOnce(true, nextGuesses.length, timeLeft, SOLVED_FINISH_DELAY_MS);
        } else if (nextGuesses.length >= KEYWORD_GUESS_MAX_TRIES) {
          setStatus("failed");
          emitFeedback([
            {
              type: "minigameAction",
              minigameId: "keywordGuess",
              action: "mismatch",
            },
          ]);
          finishOnce(false, nextGuesses.length, timeLeft, FAILED_FINISH_DELAY_MS);
        } else {
          emitFeedback([
            {
              type: "minigameAction",
              minigameId: "keywordGuess",
              action: "mismatch",
            },
          ]);
        }
        return;
      }

      if (/^[A-Z]$/.test(key) && currentInput.length < answer.length) {
        setCurrentInput((prev) => prev + key);
      }
    },
    [answer, currentInput, durationMs, finishOnce, guesses, showNotice, status, t, validGuesses],
  );

  // Physical keyboard support.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Enter") {
        event.preventDefault();
        handleKey("ENTER");
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleKey("BACKSPACE");
      } else if (/^[a-zA-Z]$/.test(event.key)) {
        event.preventDefault();
        handleKey(event.key.toUpperCase());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleKey]);

  const keyboardStatus = useMemo(() => mergeKeyboardStatus(guesses), [guesses]);
  const isTimePressure =
    status === "playing" && remainingMs <= KEYWORD_GUESS_PRESSURE_THRESHOLD_MS;
  const secondsLeft = Math.ceil(remainingMs / 1000);

  const markLabel = (mark: LetterMark): string => {
    if (mark === "correct") return t("keywordGuess.markCorrect");
    if (mark === "present") return t("keywordGuess.markPresent");
    return t("keywordGuess.markAbsent");
  };

  return (
    <div
      className="flex w-full max-w-sm flex-col items-center gap-3 select-none"
      aria-label={t("keywordGuess.boardLabel")}
    >
      {/* Header bar: tech badge, tries counter, time pressure readout */}
      <div className="flex w-full items-center justify-between text-xs font-mono">
        <span className="border-border bg-surface text-text-muted inline-flex items-center gap-1 rounded-[var(--radius-button)] border px-2 py-0.5 font-bold uppercase">
          <Terminal className="h-3 w-3 text-primary" aria-hidden="true" />
          {techKey ?? "dev"} · {answer.length}
        </span>
        <span className="text-text-muted">
          {t("keywordGuess.tries", {
            used: guesses.length,
            max: KEYWORD_GUESS_MAX_TRIES,
          })}
        </span>
        <span
          className={`inline-flex items-center gap-1 font-bold ${
            isTimePressure ? "text-error" : "text-text-muted"
          }`}
        >
          <Clock className="h-3 w-3" aria-hidden="true" />
          {secondsLeft}s
        </span>
      </div>

      {/* Inline status / notice / answer reveal */}
      <div className="min-h-5 text-center text-xs font-semibold" aria-live="polite">
        {status === "solved" && (
          <span className="text-success font-mono font-bold">
            {t("keywordGuess.solved", { word: answer })}
          </span>
        )}
        {status === "failed" && (
          <span className="text-warning font-mono font-bold">
            {t("keywordGuess.reveal", { word: answer })}
          </span>
        )}
        {status === "playing" && notice && (
          <span className="text-error">{notice}</span>
        )}
      </div>

      {/* 5-row guess grid */}
      <div className="flex flex-col gap-1.5" role="grid" aria-label={t("keywordGuess.boardLabel")}>
        {Array.from({ length: KEYWORD_GUESS_MAX_TRIES }).map((_, rowIndex) => {
          const evaluated = guesses[rowIndex];
          const isActiveRow = rowIndex === guesses.length && status === "playing";
          const rowWord = evaluated ? evaluated.word : isActiveRow ? currentInput : "";

          return (
            <motion.div
              key={isActiveRow ? `row-${rowIndex}-${shakeTick}` : `row-${rowIndex}`}
              role="row"
              className="flex justify-center gap-1.5"
              animate={
                isActiveRow && shakeTick > 0 && !reduceMotion
                  ? { x: [0, -6, 6, -4, 4, 0] }
                  : undefined
              }
              transition={{ duration: 0.28 }}
            >
              {Array.from({ length: answer.length }).map((__, colIndex) => {
                const letter = rowWord[colIndex] ?? "";
                const mark = evaluated ? evaluated.marks[colIndex] : null;
                const tileSize = answer.length >= 6 ? "h-10 w-10 text-base" : "h-11 w-11 text-lg";

                return (
                  <div
                    key={colIndex}
                    role="gridcell"
                    aria-label={
                      mark
                        ? `${letter}, ${markLabel(mark)}`
                        : letter || t("keywordGuess.emptyTile")
                    }
                    className={`relative flex items-center justify-center rounded-[var(--radius-button)] border-2 font-mono font-bold transition-colors ${tileSize} ${tileClasses(mark, Boolean(letter))}`}
                  >
                    <span>{letter}</span>
                    {mark && (
                      <span className="absolute right-0.5 bottom-0.5">
                        <MarkIcon mark={mark} className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                );
              })}
            </motion.div>
          );
        })}
      </div>

      {/* Legend (colour + shape) */}
      <div className="text-text-muted flex flex-wrap items-center justify-center gap-3 text-[11px]">
        <span className="text-success inline-flex items-center gap-1">
          <Check className="h-3 w-3" aria-hidden="true" />
          {t("keywordGuess.markCorrect")}
        </span>
        <span className="text-warning inline-flex items-center gap-1">
          <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
          {t("keywordGuess.markPresent")}
        </span>
        <span className="inline-flex items-center gap-1">
          <X className="h-3 w-3" aria-hidden="true" />
          {t("keywordGuess.markAbsent")}
        </span>
      </div>

      {/* Always-visible on-screen keyboard (mobile-first, fits 375px) */}
      <div
        className="flex w-full flex-col gap-1.5 pt-1"
        role="group"
        aria-label={t("keywordGuess.keyboardLabel")}
      >
        {KEYBOARD_ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className="flex w-full justify-center gap-1">
            {row.map((key) => {
              const isAction = key === "ENTER" || key === "BACKSPACE";
              const mark = isAction ? undefined : keyboardStatus[key];
              const ariaLabel =
                key === "ENTER"
                  ? t("keywordGuess.enter")
                  : key === "BACKSPACE"
                    ? t("keywordGuess.backspace")
                    : mark
                      ? `${key}, ${markLabel(mark)}`
                      : key;

              return (
                <button
                  key={key}
                  type="button"
                  disabled={status !== "playing"}
                  aria-label={ariaLabel}
                  onClick={() => handleKey(key)}
                  className={`relative flex h-10 touch-manipulation items-center justify-center rounded-[var(--radius-button)] border font-mono text-xs font-bold transition-colors active:scale-95 disabled:opacity-60 ${
                    isAction ? "min-w-[2.75rem] flex-[1.5] px-1.5" : "min-w-0 flex-1"
                  } ${keyClasses(mark)}`}
                >
                  {key === "ENTER" ? (
                    <CornerDownLeft className="h-4 w-4" aria-hidden="true" />
                  ) : key === "BACKSPACE" ? (
                    <Delete className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <>
                      <span>{key}</span>
                      {mark && (
                        <span className="absolute right-0.5 bottom-0.5">
                          <MarkIcon mark={mark} className="h-2 w-2" />
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default KeywordGuess;
