import { createFileRoute } from "@tanstack/react-router";
import { useGameStore } from "../store/useGameStore";
import JobOfferCard from "../components/JobOfferCard";
import { BookMarked, Search, TextSearch } from "lucide-react";
import { useState } from "react";
import { t } from "i18next";

export const Route = createFileRoute("/job")({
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
    <main className="flex flex-col gap-4 px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{t("jobs:jobs.jobSearch")}</h2>
        <button
          className="bg-button text-button-text flex cursor-pointer items-center gap-1 rounded-sm px-3 py-2 font-medium transition-all hover:brightness-110 active:scale-95"
          type="button"
          onClick={handleShowMarkedJobs}
        >
          <BookMarked size={16} />
          <span>{t("jobs:jobs.bookmarks")}</span>
        </button>
      </div>
      <button
        className="bg-button text-button-text flex w-full cursor-pointer items-center justify-center gap-2 rounded-sm px-4 py-2 font-bold transition-all hover:brightness-110 active:scale-95"
        type="button"
        onClick={handleUpdateJobs}
      >
        <Search size={16} />
        <span className="font-bold">{t("jobs:jobs.searchJobs")}</span>
        <div className="bg-button-text/20 rounded-sm p-0.5 px-1 text-xs font-bold">
          <span className="">{currentJobSearch}</span>
          <span className="">/{player.maxJobSearchTries}</span>
        </div>
      </button>
      {showMarked ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold">{t("jobs:jobs.bookmarkedJobs")}</h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <TextSearch size={16} />
              <span className="">
                {availableJobs.length} {t("common.results")}
              </span>
            </div>
          </div>
          {availableJobs.length === 0 ? (
            <p className="text-sm text-pretty text-slate-500">
              {t("jobs:jobs.noJobsBookmarked")}.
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
            <h3 className="font-bold">{t("jobs:jobs.availableJobs")}</h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <TextSearch size={16} />
              <span className="">
                {availableJobs.length} {t("common.results")}
              </span>
            </div>
          </div>
          {availableJobs.length === 0 ? (
            <p className="text-sm text-pretty text-slate-500">
              {t("jobs:jobs.noJobsAvailable")}.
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
    </main>
  );
}
