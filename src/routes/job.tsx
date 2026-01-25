import { createFileRoute } from "@tanstack/react-router";
import { useGameStore } from "../store/useGameStore";
import JobOfferCard from "../components/JobOfferCard";
import { AlertTriangle, BookMarked, Search, TextSearch } from "lucide-react";
import { useState } from "react";
import { t } from "i18next";
import { filterJobs, sortJobs } from "../gameEngine/filterAndSortJobs";
import JobFilters from "../components/JobFilters";
import type { SortByOption } from "../components/JobFilters";

export const Route = createFileRoute("/job")({
  component: RouteComponent,
});

function RouteComponent() {
  const [showBookmarked, setShowBookmarked] = useState(false);
  const [roleFilter, setRoleFilter] = useState("");
  const [seniorityFilter, setSeniorityFilter] = useState("");
  const [remoteFilter, setRemoteFilter] = useState<boolean | null>(null);
  const [sortBy, setSortBy] = useState<SortByOption>("none");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const {
    player,
    currentJobSearchTries,
    availableJobs,
    updateJobSearchResults,
  } = useGameStore();

  const filteredAndSortedAvailableJobs = sortJobs(
    filterJobs(availableJobs, roleFilter, seniorityFilter, remoteFilter),
    sortBy,
    sortOrder,
  );

  const bookmarkedJobs = availableJobs.filter((job) => job.isBookmarked);
  const filteredAndSortedBookmarkedJobs = sortJobs(
    filterJobs(bookmarkedJobs, roleFilter, seniorityFilter, remoteFilter),
    sortBy,
    sortOrder,
  );

  const handleShowBookmarkedJobs = () => {
    setShowBookmarked(!showBookmarked);
  };

  const handleUpdateJobs = () => {
    updateJobSearchResults(player);
  };

  // TODO: Find better UI for filters and sorting options, more mobile oriented

  return (
    <main className="flex flex-col gap-4 px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{t("jobs:jobs.jobSearch")}</h2>
        <button
          className={`border-button flex cursor-pointer items-center gap-1 rounded-sm border p-1.5 font-medium transition-all hover:brightness-110 active:scale-95 ${
            showBookmarked
              ? "bg-button text-button-text"
              : "bg-button/10 text-button"
          }`}
          type="button"
          onClick={handleShowBookmarkedJobs}
        >
          <BookMarked className="h-4 w-4" />
          <span className="text-xs">{t("jobs:jobs.bookmarks")}</span>
        </button>
      </div>
      <button
        className={`bg-button text-button-text flex w-full items-center justify-center gap-2 rounded-sm px-4 py-2 font-semibold transition-all hover:brightness-110 active:scale-95 ${currentJobSearchTries >= player.maxJobSearchTries ? "cursor-not-allowed opacity-80" : "cursor-pointer"}`}
        type="button"
        onClick={handleUpdateJobs}
      >
        <Search className="h-4 w-4" />
        <span>{t("jobs:jobs.searchJobs")}</span>
        <div
          className={`bg-button-text/20 flex items-center rounded-sm p-0.5 px-1 text-xs ${currentJobSearchTries >= player.maxJobSearchTries ? "bg-warning/25 text-warning gap-1" : ""}`}
        >
          {currentJobSearchTries >= player.maxJobSearchTries ? (
            <AlertTriangle className="h-4 w-4" />
          ) : null}
          <span>
            {currentJobSearchTries}/{player.maxJobSearchTries}
          </span>
        </div>
      </button>
      <JobFilters
        availableJobs={availableJobs}
        filters={{
          remote: remoteFilter,
          role: roleFilter,
          seniority: seniorityFilter,
        }}
        onFilterChange={(newFilters) => {
          setRoleFilter(newFilters.role);
          setSeniorityFilter(newFilters.seniority);
          setRemoteFilter(newFilters.remote);
        }}
        sort={{ by: sortBy, order: sortOrder }}
        onSortChange={(newSort) => {
          setSortBy(newSort.by);
          setSortOrder(newSort.order);
        }}
      />

      {showBookmarked ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">{t("jobs:jobs.bookmarkedJobs")}</h3>
            <div className="text-text-muted flex items-center gap-2 text-xs">
              <TextSearch className="h-4 w-4" />
              <span>
                {roleFilter || seniorityFilter || remoteFilter !== null
                  ? `${filteredAndSortedBookmarkedJobs.length}/`
                  : ""}
                {bookmarkedJobs.length} {t("common.results")}
              </span>
            </div>
          </div>
          {bookmarkedJobs.length === 0 ? (
            <p className="text-text-muted text-sm text-pretty">
              {t("jobs:jobs.noJobsBookmarked")}.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {filteredAndSortedBookmarkedJobs.map((job) => {
                return <JobOfferCard key={job.id} job={job} />;
              })}
            </ul>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">{t("jobs:jobs.availableJobs")}</h3>
            <div className="text-text-muted flex items-center gap-2 text-xs">
              <TextSearch className="h-4 w-4" />
              <span>
                {roleFilter || seniorityFilter || remoteFilter !== null
                  ? `${filteredAndSortedAvailableJobs.length}/`
                  : ""}
                {availableJobs.length} {t("common.results")}
              </span>
            </div>
          </div>
          {availableJobs.length === 0 ? (
            <p className="text-text-muted text-sm text-pretty">
              {t("jobs:jobs.noJobsAvailable")}.
            </p>
          ) : (
            // TODO: Add job filtering options (by seniority level, remote, etc.) from latest Copilot Chat
            <ul className="flex flex-col gap-2">
              {filteredAndSortedAvailableJobs.map((job) => {
                return <JobOfferCard key={job.id} job={job} />;
              })}
            </ul>
          )}
        </div>
      )}
    </main>
  );
}
