import { ArrowLeft, ArrowRight, GitCommitHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Tiny rules-screen preview for Commit Match. */
const CommitMatchDemo = () => {
  const { t } = useTranslation("minigames");

  return (
    <div
      className="bg-surface border-border flex flex-col gap-2 rounded-[var(--radius-card)] border p-3 font-mono text-xs"
      aria-hidden="true"
    >
      <div className="flex items-center justify-center gap-3">
        <span className="border-border bg-background text-text-muted inline-flex items-center gap-1 rounded-[var(--radius-button)] border px-2.5 py-1.5 opacity-75">
          <GitCommitHorizontal className="h-3.5 w-3.5" />
          <span>=&gt;</span>
        </span>
        <span className="text-text-muted">→</span>
        <span className="border-primary bg-background text-text inline-flex items-center gap-1 rounded-[var(--radius-button)] border-2 px-2.5 py-1.5 font-bold">
          <GitCommitHorizontal className="h-3.5 w-3.5 text-primary" />
          <span>=&gt;</span>
        </span>
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-error inline-flex items-center gap-1 font-bold">
          <ArrowLeft className="h-3 w-3" />
          {t("commitMatch.different")}
        </span>
        <span className="text-success inline-flex items-center gap-1 font-bold">
          {t("commitMatch.same")}
          <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </div>
  );
};

export default CommitMatchDemo;
