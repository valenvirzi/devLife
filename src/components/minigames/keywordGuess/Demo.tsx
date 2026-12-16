import { ArrowLeftRight, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";

const DEMO_TILES = [
  { letter: "A", mark: "correct" as const },
  { letter: "S", mark: "present" as const },
  { letter: "Y", mark: "correct" as const },
  { letter: "N", mark: "absent" as const },
  { letter: "C", mark: "correct" as const },
];

/** Tiny rules-screen preview for Keyword Guess. */
const KeywordGuessDemo = () => {
  const { t } = useTranslation("minigames");

  return (
    <div
      className="bg-surface border-border flex flex-col items-center gap-2 rounded-[var(--radius-card)] border p-3 font-mono text-xs"
      aria-hidden="true"
    >
      <div className="flex gap-1.5">
        {DEMO_TILES.map((tile, idx) => (
          <span
            key={idx}
            className={`relative flex h-8 w-8 items-center justify-center rounded-[var(--radius-button)] border-2 font-bold ${
              tile.mark === "correct"
                ? "border-success bg-success/20 text-success"
                : tile.mark === "present"
                  ? "border-warning bg-warning/20 text-warning"
                  : "border-border bg-background text-text-muted opacity-70"
            }`}
          >
            {tile.letter}
            <span className="absolute right-0.5 bottom-0.5">
              {tile.mark === "correct" ? (
                <Check className="h-2 w-2" />
              ) : tile.mark === "present" ? (
                <ArrowLeftRight className="h-2 w-2" />
              ) : (
                <X className="h-2 w-2" />
              )}
            </span>
          </span>
        ))}
      </div>
      <div className="text-text-muted flex flex-wrap justify-center gap-3 text-[11px]">
        <span className="text-success inline-flex items-center gap-1">
          <Check className="h-3 w-3" />
          {t("keywordGuess.markCorrect")}
        </span>
        <span className="text-warning inline-flex items-center gap-1">
          <ArrowLeftRight className="h-3 w-3" />
          {t("keywordGuess.markPresent")}
        </span>
        <span className="inline-flex items-center gap-1">
          <X className="h-3 w-3" />
          {t("keywordGuess.markAbsent")}
        </span>
      </div>
    </div>
  );
};

export default KeywordGuessDemo;
