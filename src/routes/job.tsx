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
import CurrentJob from "../components/job/CurrentJob";
import QuitJobBtn from "../components/job/QuitJobBtn";

export const Route = createFileRoute("/job")({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  const [showBookmarked, setShowBookmarked] = useState(false);
  const [roleFilter, setRoleFilter] = useState("");
  const [seniorityFilter, setSeniorityFilter] = useState("");
  const [remoteFilter, setRemoteFilter] = useState<boolean | null>(null);
  const [sortBy, setSortBy] = useState<SortByOption>("none");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const { currentJob, availableJobs } = useGameStore();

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
      {currentJob ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold">Current Job</h2>
            <QuitJobBtn />
          </div>
          <CurrentJob />
          <hr className="border-border mt-2" />
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{t("jobs:jobs.jobSearch")}</h2>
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
    </main>
  );
}
