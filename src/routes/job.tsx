import { createFileRoute } from "@tanstack/react-router";
import { useGameStore } from "../store/useGameStore";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { filterJobs, sortJobs } from "../gameEngine/filterAndSortJobs";
import JobFilters from "../components/job/JobFilters";
import type { SortByOption } from "../components/job/JobFilters";
import SearchJobsBtn from "../components/job/SearchJobsBtn";
import ToggleBookmarkedJobsBtn from "../components/job/ToggleBookmarkedJobsBtn";
import JobsList from "../components/job/JobsList";
import CurrentJobSection from "../components/job/CurrentJobSection";

export const Route = createFileRoute("/job")({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<"my-job" | "market">("my-job");
  const [showBookmarked, setShowBookmarked] = useState(false);
  const [roleFilter, setRoleFilter] = useState("");
  const [seniorityFilter, setSeniorityFilter] = useState("");
  const [remoteFilter, setRemoteFilter] = useState<boolean | null>(null);
  const [sortBy, setSortBy] = useState<SortByOption>("none");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const { availableJobs, currentJob } = useGameStore();
  const hasCurrentJob = currentJob != null;
  const effectiveTab = hasCurrentJob ? activeTab : "market";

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

  return (
    <main className="flex flex-col gap-4 px-5 py-4">
      {hasCurrentJob && (
        <div
          role="tablist"
          aria-label={t("jobs:jobs.tabs.label", { defaultValue: "Job views" })}
          className="ui-segmented relative flex w-full p-1"
        >
          <div
            aria-hidden="true"
            className={`ui-segmented-thumb absolute top-1 bottom-1 w-[calc(50%-4px)] transition-all duration-200 ease-in-out ${
              effectiveTab === "my-job" ? "left-1" : "left-1/2"
            }`}
          />
          <button
            type="button"
            role="tab"
            aria-selected={effectiveTab === "my-job"}
            onClick={() => setActiveTab("my-job")}
            className={`relative z-10 flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-md px-3 text-sm font-semibold transition-colors duration-200 ${
              effectiveTab === "my-job"
                ? "text-button-text"
                : "text-text-muted hover:text-text"
            }`}
          >
            {t("jobs:jobs.tabs.myJob", { defaultValue: "My Job" })}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={effectiveTab === "market"}
            onClick={() => setActiveTab("market")}
            className={`relative z-10 flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-md px-3 text-sm font-semibold transition-colors duration-200 ${
              effectiveTab === "market"
                ? "text-button-text"
                : "text-text-muted hover:text-text"
            }`}
          >
            {t("jobs:jobs.tabs.jobMarket", { defaultValue: "Job Market" })}
          </button>
        </div>
      )}

      {effectiveTab === "my-job" ? (
        <div role="tabpanel" className="flex flex-col gap-4">
          <CurrentJobSection />
        </div>
      ) : (
        <div role="tabpanel" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg font-bold">{t("jobs:jobs.jobSearch")}</h1>
            <ToggleBookmarkedJobsBtn
              showBookmarked={showBookmarked}
              handleShowBookmarkedJobs={handleShowBookmarkedJobs}
            />
          </div>
          <SearchJobsBtn />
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
          <JobsList
            key={showBookmarked ? "bookmarked" : "available"}
            filteredAndSortedJobs={
              showBookmarked
                ? filteredAndSortedBookmarkedJobs
                : filteredAndSortedAvailableJobs
            }
            remoteFilter={remoteFilter}
            roleFilter={roleFilter}
            seniorityFilter={seniorityFilter}
            showBookmarked={showBookmarked}
          />
        </div>
      )}
    </main>
  );
}
