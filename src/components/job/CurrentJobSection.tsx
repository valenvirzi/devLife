import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import CurrentJob from "./CurrentJob";
import QuitJobBtn from "./QuitJobBtn";

const CurrentJobSection = () => {
  const { t } = useTranslation();
  const { currentJob } = useGameStore();

  if (!currentJob)
    return (
      <div className="flex flex-col gap-2">
        <h2 className="text-xl font-bold">{t("jobs:jobs.currentJob")}</h2>
        <p className="text-text-muted text-center text-sm text-pretty">
          {t("jobs:jobs.currentlyUnemployed")}.
        </p>
      </div>
    );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{t("jobs:jobs.currentJob")}</h2>
        <QuitJobBtn />
      </div>
      <CurrentJob />
    </div>
  );
};

export default CurrentJobSection;
