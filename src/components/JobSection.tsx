import { Briefcase } from "lucide-react";
import { useGameStore } from "../store/useGameStore";
import JobTask from "./JobTask";
import RemoteTag from "./RemoteTag";
import { Link } from "@tanstack/react-router";
import { t } from "i18next";

const JobSection = () => {
  const { currentJob, currentJobTask } = useGameStore();

  return (
    <div className="flex flex-col items-stretch gap-2">
      {currentJob ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <h3 className="text-text-muted font-medium tracking-wider uppercase">
                {t("jobs:jobs.yourJob")}
              </h3>
              {currentJob.isRemote && <RemoteTag />}
            </div>
            <div className="flex justify-between gap-1">
              <h2 className="text-text text-lg font-bold tracking-tight">
                {currentJob.title}
              </h2>
              <span className="mt-1 min-w-[9ch] text-right text-sm font-semibold uppercase opacity-50">
                {currentJob.seniorityLevel}
              </span>
            </div>
            <div className="text-text-muted flex items-center gap-2 text-sm">
              <Briefcase size={14} />
              <span>{currentJob.company}</span>
            </div>
          </div>
          {currentJobTask && <JobTask task={currentJobTask} />}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <p className="text-text-muted text-sm">
            {t("jobs:jobs.currentlyUnemployed")}.
          </p>
          <Link
            to="/job"
            className={`bg-secondary flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded p-2 text-sm font-bold text-white shadow-lg shadow-indigo-900/50 transition-all hover:brightness-110 active:scale-95`}
          >
            {t("jobs:jobs.browseJobs")}
          </Link>
        </div>
      )}
    </div>
  );
};

export default JobSection;
