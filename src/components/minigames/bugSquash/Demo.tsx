import { Bug, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Tiny static/animated legend shown on the Focused Session rules screen. */
const BugSquashDemo = () => {
  const { t } = useTranslation("minigames");

  return (
    <div className="bg-surface border-border flex flex-col gap-2 rounded-[var(--radius-card)] border p-3 font-mono text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="border-error bg-background text-error inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2 py-1 font-bold">
          <Bug className="h-3.5 w-3.5" aria-hidden="true" />
          {t("bugSquash.demoTap")}
        </span>
        <span className="text-text-muted">{t("bugSquash.demoTapHint")}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="border-accent bg-background text-accent inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2 py-1 font-bold">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {t("bugSquash.featureChip")}
        </span>
        <span className="text-text-muted">{t("bugSquash.demoAvoidHint")}</span>
      </div>
    </div>
  );
};

export default BugSquashDemo;
