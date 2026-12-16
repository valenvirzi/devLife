import { Rocket } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useReducedMotion } from "../../motion/useReducedMotion";

const DeployMashDemo = () => {
  const { t } = useTranslation("minigames");
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex flex-col items-center gap-2.5 p-3 rounded-theme bg-surface-secondary border border-border-primary">
      <div className="w-full h-3 rounded-theme bg-surface-elevated border border-border-primary overflow-hidden">
        <div
          className={`h-full w-3/4 bg-accent-primary ${
            reduceMotion ? "" : "animate-pulse"
          }`}
        />
      </div>
      <div className="flex items-center gap-2 px-4 py-1.5 rounded-theme bg-accent-primary text-white text-xs font-bold shadow-theme-sm">
        <Rocket className="w-3.5 h-3.5" />
        <span>{t("deployMash.deployButton")}</span>
      </div>
      <span className="text-[11px] text-text-muted">
        {t("deployMash.demoHint")}
      </span>
    </div>
  );
};

export default DeployMashDemo;
