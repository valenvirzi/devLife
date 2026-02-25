import { useGameStore } from "../../store/useGameStore";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import CurrentJobSection from "../job/CurrentJobSection";

const IndexJobSection = () => {
  const { t } = useTranslation();
  const { currentJob } = useGameStore();

  return (
    <div className="flex flex-col items-stretch gap-2">
      {currentJob ? (
        <CurrentJobSection />
      ) : (
        <div className="flex flex-col items-center gap-4">
          <p className="text-text-muted text-sm">
            {t("jobs:jobs.currentlyUnemployed")}.
          </p>
          <Link
            to="/job"
            className={`bg-button text-button-text flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded p-2 text-sm font-bold transition-all hover:brightness-110 active:scale-95`}
          >
            {t("jobs:jobs.browseJobs")}
          </Link>
        </div>
      )}
    </div>
  );
};

export default IndexJobSection;
