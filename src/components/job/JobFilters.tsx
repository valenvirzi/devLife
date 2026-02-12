import { useTranslation } from "react-i18next";
import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useState } from "react";
import { getUniqueValues } from "../../gameEngine/filterAndSortJobs";
import type { Job } from "../../gameEngine/interfaces/Job";

export type SortByOption =
  | "none"
  | "salary"
  | "focusImpact"
  | "energyImpact"
  | "xpBonus"
  | "applicants";
type SortOrder = "asc" | "desc";

interface FilterState {
  role: string;
  seniority: string;
  remote: boolean | null;
}

interface SortState {
  by: SortByOption;
  order: SortOrder;
}

interface JobFiltersProps {
  availableJobs: Job[];
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  sort: SortState;
  onSortChange: (sort: SortState) => void;
}

const JobFilters = ({
  availableJobs,
  filters,
  onFilterChange,
  sort,
  onSortChange,
}: JobFiltersProps) => {
  const { t } = useTranslation();
  const [showFilters, setShowFilters] = useState(false);

  const availableRoles = getUniqueValues(availableJobs, "title");
  const availableSeniorities = getUniqueValues(availableJobs, "seniorityLevel");

  const toggleShowFilters = () => {
    const newState = !showFilters;
    setShowFilters(newState);
    document.body.style.overflow = newState ? "hidden" : "";
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      toggleShowFilters();
    }
  };

  return (
    <>
      <button
        className={`border-button flex items-center gap-2 rounded-sm border p-2 px-3 transition-all active:scale-95 md:hidden ${showFilters ? "bg-button" : "bg-button/5"}`}
        onClick={toggleShowFilters}
        type="button"
      >
        <SlidersHorizontal />
        <span className="font-semibold">
          {t("jobs:filter.filtersAndSorting")}
        </span>
      </button>
      {/* Mobile Filters Modal */}
      <div
        className={`fixed inset-0 z-30 flex flex-col justify-end bg-black/40 transition-opacity duration-300 md:hidden ${
          showFilters
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        onClick={handleBackdropClick}
        inert={!showFilters ? true : undefined}
      >
        <div
          className={`bg-background flex w-full flex-col gap-4 rounded-t-md px-5 py-4 transition-transform duration-300 ease-out ${
            showFilters ? "translate-y-0" : "translate-y-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal />
              <h4 className="font-semibold">
                {t("jobs:filter.filtersAndSorting")}
              </h4>
            </div>
            <button
              className="border-button text-button-text bg-button/20 flex items-center justify-center rounded-sm border"
              onClick={toggleShowFilters}
              type="button"
            >
              <X />
            </button>
          </div>
          <section className="flex flex-col gap-2">
            <h4 className="text-text-muted text-sm font-semibold uppercase">
              {t("jobs:filter.filters")}
            </h4>
            <div className="flex flex-col gap-1">
              <label htmlFor="role-filter" className="text-xs font-semibold">
                {t("jobs:filter.role")}
              </label>
              <select
                id="role-filter-mobile"
                value={filters.role}
                onChange={(e) =>
                  onFilterChange({ ...filters, role: e.target.value })
                }
                className="border-button text-button-text bg-button/20 rounded-sm border p-2 text-sm outline-none"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableRoles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="seniority-filter"
                className="text-xs font-semibold"
              >
                {t("jobs:filter.seniority")}
              </label>
              <select
                id="seniority-filter-mobile"
                value={filters.seniority}
                onChange={(e) =>
                  onFilterChange({ ...filters, seniority: e.target.value })
                }
                className="border-button text-button-text bg-button/20 rounded-sm border p-2 text-sm outline-none"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableSeniorities.map((seniority) => (
                  <option key={seniority} value={seniority}>
                    {seniority}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.remote")}
              </legend>
              <div className="flex gap-3">
                <label
                  className={`border-button flex items-center gap-1 rounded-sm border p-2 px-4 ${filters.remote === null ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="all"
                    checked={filters.remote === null}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: null })
                    }
                    className="hidden cursor-pointer"
                  />
                  <span className="text-sm">{t("jobs:filter.all")}</span>
                </label>
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-4 ${filters.remote === true ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="remote"
                    checked={filters.remote === true}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: true })
                    }
                    className="hidden cursor-pointer"
                  />
                  <span className="text-sm">{t("jobs:filter.remote")}</span>
                </label>
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-4 ${filters.remote === false ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="local"
                    checked={filters.remote === false}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: false })
                    }
                    className="hidden cursor-pointer"
                  />
                  <span className="text-sm">{t("jobs:filter.onSite")}</span>
                </label>
              </div>
            </div>
          </section>
          <section className="flex flex-col gap-2">
            <h4 className="text-text-muted text-sm font-semibold uppercase">
              {t("jobs:filter.sortBy")}
            </h4>
            <div className="flex flex-col gap-1">
              <label htmlFor="sort-by" className="text-xs font-semibold">
                {t("jobs:filter.sortBy")}
              </label>
              <select
                id="sort-by-mobile"
                value={sort.by}
                onChange={(e) =>
                  onSortChange({ ...sort, by: e.target.value as SortByOption })
                }
                className="border-button text-button-text bg-button/20 rounded-sm border p-2 text-sm outline-none"
              >
                <option value="none">{t("jobs:filter.none")}</option>
                <option value="salary">{t("jobs:filter.salary")}</option>
                <option value="focusImpact">
                  {t("jobs:filter.focusImpact")}
                </option>
                <option value="energyImpact">
                  {t("jobs:filter.energyImpact")}
                </option>
                <option value="xpBonus">{t("jobs:filter.xpBonus")}</option>
                <option value="applicants">
                  {t("jobs:filter.applicants")}
                </option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.order")}
              </legend>
              <div className="flex gap-3">
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-3 ${sort.order === "desc" ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder"
                    value="desc"
                    checked={sort.order === "desc"}
                    onChange={() => onSortChange({ ...sort, order: "desc" })}
                    className="hidden cursor-pointer"
                  />
                  <ArrowDownWideNarrow />
                </label>
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-3 ${sort.order === "asc" ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder"
                    value="asc"
                    checked={sort.order === "asc"}
                    onChange={() => onSortChange({ ...sort, order: "asc" })}
                    className="hidden cursor-pointer"
                  />
                  <ArrowUpWideNarrow />
                </label>
              </div>
            </div>
          </section>
          <button
            onClick={() => {
              onFilterChange({ role: "", seniority: "", remote: null });
              onSortChange({ by: "none", order: "desc" });
              toggleShowFilters();
            }}
            className="border-button text-button-text bg-button/10 mt-1 flex cursor-pointer items-center gap-1 self-start rounded-sm border p-2 text-sm transition-all hover:brightness-110 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t("jobs:filter.reset")}</span>
          </button>
        </div>
      </div>
      {/* Default Filters UI */}
      <div className="border-text-muted hidden flex-wrap justify-between gap-4 rounded-sm border p-3 md:flex">
        <div className="flex flex-col gap-2">
          <h4 className="text-text-muted text-sm font-semibold uppercase">
            {t("jobs:filter.filters")}
          </h4>
          <div className="flex items-stretch gap-4">
            <div className="flex flex-col justify-between gap-1">
              <label htmlFor="role-filter" className="text-xs font-semibold">
                {t("jobs:filter.role")}
              </label>
              <select
                id="role-filter"
                value={filters.role}
                onChange={(e) =>
                  onFilterChange({ ...filters, role: e.target.value })
                }
                className="border-button text-button-text bg-button rounded-sm border p-2 text-sm outline-none"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableRoles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col justify-between gap-1">
              <label
                htmlFor="seniority-filter"
                className="text-xs font-semibold"
              >
                {t("jobs:filter.seniority")}
              </label>
              <select
                id="seniority-filter"
                value={filters.seniority}
                onChange={(e) =>
                  onFilterChange({ ...filters, seniority: e.target.value })
                }
                className="border-button text-button-text bg-button rounded-sm border p-2 text-sm outline-none"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableSeniorities.map((seniority) => (
                  <option key={seniority} value={seniority}>
                    {seniority}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col justify-between gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.remote")}
              </legend>
              <div className="flex gap-2">
                <label
                  className={`border-button flex items-center gap-1 rounded-sm border p-2 px-4 ${filters.remote === null ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="all"
                    checked={filters.remote === null}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: null })
                    }
                    className="hidden cursor-pointer"
                  />
                  <span className="text-sm">{t("jobs:filter.all")}</span>
                </label>
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-4 ${filters.remote === true ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="remote"
                    checked={filters.remote === true}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: true })
                    }
                    className="hidden cursor-pointer"
                  />
                  <span className="text-sm">{t("jobs:filter.remote")}</span>
                </label>
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-4 ${filters.remote === false ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="local"
                    checked={filters.remote === false}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: false })
                    }
                    className="hidden cursor-pointer"
                  />
                  <span className="text-sm">{t("jobs:filter.onSite")}</span>
                </label>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <h4 className="text-text-muted text-sm font-semibold uppercase">
            {t("jobs:filter.sortBy")}
          </h4>
          <div className="flex items-stretch gap-4">
            <div className="flex flex-col justify-between gap-1">
              <label htmlFor="sort-by" className="text-xs font-semibold">
                {t("jobs:filter.sortBy")}
              </label>
              <select
                id="sort-by"
                value={sort.by}
                onChange={(e) =>
                  onSortChange({ ...sort, by: e.target.value as SortByOption })
                }
                className="border-button text-button-text bg-button rounded-sm border p-2 text-sm outline-none"
              >
                <option value="none">{t("jobs:filter.none")}</option>
                <option value="salary">{t("jobs:filter.salary")}</option>
                <option value="focusImpact">
                  {t("jobs:filter.focusImpact")}
                </option>
                <option value="energyImpact">
                  {t("jobs:filter.energyImpact")}
                </option>
                <option value="xpBonus">{t("jobs:filter.xpBonus")}</option>
                <option value="applicants">
                  {t("jobs:filter.applicants")}
                </option>
              </select>
            </div>
            <div className="flex flex-col justify-between gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.order")}
              </legend>
              <div className="flex gap-2">
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-3 ${sort.order === "desc" ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder"
                    value="desc"
                    checked={sort.order === "desc"}
                    onChange={() => onSortChange({ ...sort, order: "desc" })}
                    className="hidden cursor-pointer"
                  />
                  <ArrowDownWideNarrow />
                </label>
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-3 ${sort.order === "asc" ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder"
                    value="asc"
                    checked={sort.order === "asc"}
                    onChange={() => onSortChange({ ...sort, order: "asc" })}
                    className="hidden cursor-pointer"
                  />
                  <ArrowUpWideNarrow />
                </label>
              </div>
            </div>
          </div>
        </div>
        <button
          onClick={() => {
            onFilterChange({ role: "", seniority: "", remote: null });
            onSortChange({ by: "none", order: "desc" });
          }}
          className="bg-button text-button-text flex items-center gap-2 self-end rounded-sm p-2 px-4 text-sm hover:brightness-110"
        >
          <RotateCcw className="h-4 w-4" />
          <span>{t("jobs:filter.reset")}</span>
        </button>
      </div>
    </>
  );
};

export default JobFilters;
