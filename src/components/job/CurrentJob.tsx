import { useTranslation } from "react-i18next";
import { Briefcase } from "lucide-react";
import JobTask from "./JobTask";
import RemoteTag from "../RemoteTag";
import { useGameStore } from "../../store/useGameStore";

const CurrentJob = () => {
  const { t } = useTranslation();
  const { currentJob, currentJobTask } = useGameStore();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <h3 className="text-text-muted font-medium tracking-wider uppercase">
            {t("jobs:jobs.yourJob")}
          </h3>
          {currentJob?.isRemote && <RemoteTag />}
        </div>
        <div className="flex justify-between gap-1">
          <h2 className="text-text text-lg font-bold tracking-tight">
            {currentJob?.title}
          </h2>
          <span className="mt-1 min-w-[9ch] text-right text-sm font-semibold uppercase opacity-50">
            {currentJob?.seniorityLevel}
          </span>
        </div>
        <div className="text-text-muted flex items-center gap-2 text-sm">
          <Briefcase className="h-3.5 w-3.5" />
          <span>{currentJob?.company}</span>
        </div>
      </div>
      {currentJobTask && <JobTask task={currentJobTask} />}
    </div>
  );
};

export default CurrentJob;
