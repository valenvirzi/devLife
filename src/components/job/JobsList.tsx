import { useTranslation } from "react-i18next";
import { RotateCcw, TextSearch } from "lucide-react";
import JobOfferCard from "./JobOfferCard";
import { useGameStore } from "../../store/useGameStore";
import type { Job } from "../../gameEngine/interfaces/Job";

const JobsList = ({
  roleFilter,
  seniorityFilter,
  remoteFilter,
  filteredAndSortedJobs,
  showBookmarked = false,
  onResetFilters,
}: {
  roleFilter: string;
  seniorityFilter: string;
  remoteFilter: boolean | null;
  filteredAndSortedJobs: Job[];
  showBookmarked: boolean;
  onResetFilters?: () => void;
}) => {
  const { t } = useTranslation();
  const { availableJobs } = useGameStore();

  const jobsList = showBookmarked
    ? availableJobs.filter((job) => job.isBookmarked)
    : availableJobs;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">
          {showBookmarked
            ? t("jobs:jobs.bookmarkedJobs")
            : t("jobs:jobs.availableJobs")}
        </h3>
        <div className="text-text-muted flex items-center gap-2 text-xs">
          <TextSearch className="h-4 w-4" />
          <span>
            {roleFilter || seniorityFilter || remoteFilter !== null
              ? `${filteredAndSortedJobs.length}/`
              : ""}
            {jobsList.length} {t("common.results")}
          </span>
        </div>
      </div>
      {jobsList.length === 0 ? (
        <p className="text-text-muted text-sm text-pretty">
          {showBookmarked
            ? t("jobs:jobs.noJobsBookmarked")
            : t("jobs:jobs.noJobsAvailable")}
          .
        </p>
      ) : filteredAndSortedJobs.length === 0 ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-text-muted text-sm text-pretty">
            {t("jobs:jobs.noJobsWithCurrentFilters")}.
          </p>
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="ui-button-secondary flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("jobs:filter.reset")}</span>
            </button>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {filteredAndSortedJobs.map((job) => {
            return <JobOfferCard key={job.id} job={job} />;
          })}
        </ul>
      )}
    </div>
  );
};

export default JobsList;
