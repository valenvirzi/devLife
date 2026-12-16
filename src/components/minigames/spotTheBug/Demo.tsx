import { useTranslation } from "react-i18next";
import { SpotIcon } from "./Icons";

/** Tiny legend shown on the Focused Session rules screen for Spot the Bug. */
const SpotTheBugDemo = () => {
  const { t } = useTranslation("minigames");

  return (
    <div className="bg-surface border-border flex flex-col gap-2.5 rounded-[var(--radius-card)] border p-3 font-mono text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <SpotIcon pairId="checkVsCross" isBug={false} className="h-6 w-6" />
          <SpotIcon pairId="checkVsCross" isBug={false} className="h-6 w-6" />
          <span className="border-error bg-background inline-flex rounded-[var(--radius-button)] border p-0.5">
            <SpotIcon pairId="checkVsCross" isBug={true} className="h-6 w-6" />
          </span>
          <SpotIcon pairId="checkVsCross" isBug={false} className="h-6 w-6" />
        </div>
        <span className="text-text-muted">{t("spotTheBug.demoFindHint")}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="border-warning bg-background text-warning inline-flex items-center rounded-[var(--radius-pill)] border px-2 py-0.5 font-bold">
          {t("spotTheBug.penalty")}
        </span>
        <span className="text-text-muted">
          {t("spotTheBug.demoPenaltyHint")}
        </span>
      </div>
    </div>
  );
};

export default SpotTheBugDemo;
