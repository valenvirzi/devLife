import { createFileRoute } from "@tanstack/react-router";
import { useGameStore } from "../store/useGameStore";
import JobOfferCard from "../components/JobOfferCard";
import { BookMarked, Search, TextSearch } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/jobs")({
  component: RouteComponent,
});

function RouteComponent() {
  const [showMarked, setShowMarked] = useState(false);
  const { player, currentJobSearch, availableJobs, updateJobSearchResults } =
    useGameStore();

  const handleShowMarkedJobs = () => {
    setShowMarked(!showMarked);
  };

  const handleUpdateJobs = () => {
    updateJobSearchResults(player);
  };

  return (
    <div className="flex min-h-screen flex-col gap-4 bg-gradient-to-r from-slate-800 to-slate-900 px-5 py-4 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Job Search</h2>
        <button
          className={`flex cursor-pointer items-center gap-1 rounded-sm border border-blue-400 p-1 text-xs font-semibold transition-all hover:bg-blue-400 hover:text-blue-900 active:scale-95 ${showMarked ? "bg-blue-400 text-blue-900" : "bg-blue-400/10 text-blue-400"}`}
          type="button"
          onClick={handleShowMarkedJobs}
        >
          <BookMarked size={16} />
          <span>Bookmarks</span>
        </button>
      </div>
      <button
        className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded bg-indigo-600 p-2 text-sm text-white shadow-lg shadow-indigo-900/50 transition-all hover:bg-indigo-500 active:scale-95`}
        type="button"
        onClick={handleUpdateJobs}
      >
        <Search size={16} />
        <span className="font-bold">Search for jobs</span>
        <div className="rounded-sm bg-indigo-300/20 p-0.5 px-1 text-xs font-bold">
          <span className="">{currentJobSearch}</span>
          <span className="">/{player.maxJobSearchTries}</span>
        </div>
      </button>
      {showMarked ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold">Bookmarked Jobs</h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <TextSearch size={16} />
              <span className="">{availableJobs.length} results</span>
            </div>
          </div>
          {availableJobs.length === 0 ? (
            <p className="text-sm text-pretty text-slate-500">
              No jobs currently bookmarked.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {availableJobs.map((job) => {
                return <JobOfferCard key={job.id} job={job} />;
              })}
            </ul>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold">Available Jobs</h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <TextSearch size={16} />
              <span className="">{availableJobs.length} results</span>
            </div>
          </div>
          {availableJobs.length === 0 ? (
            <p className="text-sm text-pretty text-slate-500">
              No jobs currently available, try searching for new jobs.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {availableJobs.map((job) => {
                return <JobOfferCard key={job.id} job={job} />;
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
