import { Briefcase } from "lucide-react";
import { useGameStore } from "../store/useGameStore";
import JobTask from "./JobTask";
import RemoteTag from "./RemoteTag";
import { Link } from "@tanstack/react-router";

const JobSection = () => {
  const { player, currentJob, currentJobTask, updateJobSearchResults } =
    useGameStore();

  const handleUpdateJobs = () => {
    updateJobSearchResults(player);
  };

  return (
    <div className="flex flex-col items-stretch gap-2">
      {currentJob ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <h3 className="font-medium tracking-wider text-slate-500 uppercase">
                Your Job
              </h3>
              {currentJob.isRemote && <RemoteTag />}
            </div>
            <div className="flex justify-between gap-1">
              <h2 className="text-lg font-bold tracking-tight text-white">
                {currentJob.title}
              </h2>
              <span className="mt-1 min-w-[9ch] text-right text-sm font-semibold uppercase opacity-50">
                {currentJob.seniorityLevel}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Briefcase size={14} />
              <span>{currentJob.company}</span>
            </div>
          </div>
          {currentJobTask && <JobTask task={currentJobTask} />}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <p className="text-sm text-slate-500">
            You are currently unemployed.
          </p>
          <Link
            to="/jobs"
            className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded bg-indigo-600 p-2 text-sm font-bold text-white shadow-lg shadow-indigo-900/50 transition-all hover:bg-indigo-500 active:scale-95`}
          >
            Browse available job offers
          </Link>

          <button
            className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded bg-indigo-600 p-2 text-sm font-bold text-white shadow-lg shadow-indigo-900/50 transition-all hover:bg-indigo-500 active:scale-95`}
            type="button"
            onClick={handleUpdateJobs}
          >
            Look for jobs
          </button>
        </div>
      )}
    </div>
  );
};

export default JobSection;
