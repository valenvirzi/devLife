import { useTranslation } from "react-i18next";
import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { getUniqueValues } from "../../gameEngine/filterAndSortJobs";
import type { Job } from "../../gameEngine/interfaces/Job";
import { useReducedMotion } from "../motion/useReducedMotion";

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
  const reducedMotion = useReducedMotion();
  const [showFilters, setShowFilters] = useState(false);

  const availableRoles = getUniqueValues(availableJobs, "title");
  const availableSeniorities = getUniqueValues(availableJobs, "seniorityLevel");

  const getRoleLabel = (role: string) => {
    const match = availableJobs.find((job) => job.title === role);
    return match?.titleKey
      ? t(match.titleKey, { ...match.titleParams, defaultValue: role })
      : role;
  };

  const activeCount =
    (filters.role ? 1 : 0) +
    (filters.seniority ? 1 : 0) +
    (filters.remote !== null ? 1 : 0) +
    (sort.by !== "none" ? 1 : 0);

  useEffect(() => {
    document.body.style.overflow = showFilters ? "hidden" : "";
    if (!showFilters) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowFilters(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [showFilters]);

  const toggleShowFilters = () => {
    setShowFilters((prev) => !prev);
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      setShowFilters(false);
    }
  };

  return (
    <>
      <button
        className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 px-3 py-2 md:hidden ${showFilters || activeCount > 0 ? "ui-button-primary" : "ui-button-secondary"}`}
        onClick={toggleShowFilters}
        type="button"
        aria-expanded={showFilters}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        <span className="text-sm font-semibold">
          {t("jobs:filter.filtersAndSorting")}
        </span>
        {activeCount > 0 && (
          <span className="bg-background/20 rounded-full px-1.5 py-0.5 font-mono text-xs font-bold">
            {activeCount}
          </span>
        )}
      </button>
      {/* Mobile Filters Bottom Sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("jobs:filter.filtersAndSorting")}
        className={`bg-background/70 fixed inset-0 z-50 flex flex-col justify-end backdrop-blur-xs md:hidden ${
          reducedMotion ? "" : "transition-opacity duration-200"
        } ${
          showFilters
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        onClick={handleBackdropClick}
        inert={!showFilters ? true : undefined}
      >
        <div
          className={`ui-modal flex max-h-[85vh] w-full flex-col gap-4 overflow-y-auto rounded-b-none px-5 py-4 ${
            reducedMotion ? "" : "transition-transform duration-200 ease-out"
          } ${showFilters ? "translate-y-0" : "translate-y-full"}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <h4 className="font-semibold">
                {t("jobs:filter.filtersAndSorting")}
              </h4>
            </div>
            <button
              className="ui-button-secondary flex min-h-11 min-w-11 cursor-pointer items-center justify-center"
              onClick={toggleShowFilters}
              type="button"
              aria-label={t("common.close")}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <section className="flex flex-col gap-2">
            <h4 className="text-text-muted text-sm font-semibold uppercase">
              {t("jobs:filter.filters")}
            </h4>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="role-filter-mobile"
                className="text-xs font-semibold"
              >
                {t("jobs:filter.role")}
              </label>
              <select
                id="role-filter-mobile"
                value={filters.role}
                onChange={(e) =>
                  onFilterChange({ ...filters, role: e.target.value })
                }
                className="ui-input p-2 text-sm"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableRoles.map((role) => (
                  <option key={role} value={role}>
                    {getRoleLabel(role)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="seniority-filter-mobile"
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
                className="ui-input p-2 text-sm"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableSeniorities.map((seniority) => (
                  <option key={seniority} value={seniority}>
                    {t(`jobs:templates.levels.${seniority}`, {
                      defaultValue: seniority,
                    })}
                  </option>
                ))}
              </select>
            </div>
            <fieldset className="flex flex-col gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.remote")}
              </legend>
              <div className="flex gap-3">
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1 p-2 px-4 focus-within:ring-2 ${filters.remote === null ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="remote-mobile"
                    value="all"
                    checked={filters.remote === null}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: null })
                    }
                    className="sr-only"
                  />
                  <span className="text-sm">{t("jobs:filter.all")}</span>
                </label>
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1 p-2 px-4 focus-within:ring-2 ${filters.remote === true ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="remote-mobile"
                    value="remote"
                    checked={filters.remote === true}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: true })
                    }
                    className="sr-only"
                  />
                  <span className="text-sm">{t("jobs:filter.remote")}</span>
                </label>
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1 p-2 px-4 focus-within:ring-2 ${filters.remote === false ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="remote-mobile"
                    value="local"
                    checked={filters.remote === false}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: false })
                    }
                    className="sr-only"
                  />
                  <span className="text-sm">{t("jobs:filter.onSite")}</span>
                </label>
              </div>
            </fieldset>
          </section>
          <section className="flex flex-col gap-2">
            <h4 className="text-text-muted text-sm font-semibold uppercase">
              {t("jobs:filter.sortBy")}
            </h4>
            <div className="flex flex-col gap-1">
              <label htmlFor="sort-by-mobile" className="text-xs font-semibold">
                {t("jobs:filter.sortBy")}
              </label>
              <select
                id="sort-by-mobile"
                value={sort.by}
                onChange={(e) =>
                  onSortChange({ ...sort, by: e.target.value as SortByOption })
                }
                className="ui-input p-2 text-sm"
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
            <fieldset className="flex flex-col gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.order")}
              </legend>
              <div className="flex gap-3">
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1.5 p-2 px-3 focus-within:ring-2 ${sort.order === "desc" ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder-mobile"
                    value="desc"
                    checked={sort.order === "desc"}
                    onChange={() => onSortChange({ ...sort, order: "desc" })}
                    aria-label={t("jobs:filter.descending")}
                    className="sr-only"
                  />
                  <ArrowDownWideNarrow className="h-4 w-4" aria-hidden="true" />
                  <span className="text-sm">
                    {t("jobs:filter.descendingShort", { defaultValue: "Desc" })}
                  </span>
                </label>
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1.5 p-2 px-3 focus-within:ring-2 ${sort.order === "asc" ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder-mobile"
                    value="asc"
                    checked={sort.order === "asc"}
                    onChange={() => onSortChange({ ...sort, order: "asc" })}
                    aria-label={t("jobs:filter.ascending")}
                    className="sr-only"
                  />
                  <ArrowUpWideNarrow className="h-4 w-4" aria-hidden="true" />
                  <span className="text-sm">
                    {t("jobs:filter.ascendingShort", { defaultValue: "Asc" })}
                  </span>
                </label>
              </div>
            </fieldset>
          </section>
          <div className="mt-1 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onFilterChange({ role: "", seniority: "", remote: null });
                onSortChange({ by: "none", order: "desc" });
              }}
              className="ui-button-secondary flex cursor-pointer items-center justify-center gap-1.5 px-4 py-2 text-sm"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t("jobs:filter.reset")}</span>
            </button>
            <button
              type="button"
              onClick={toggleShowFilters}
              className="ui-button-primary flex flex-1 cursor-pointer items-center justify-center px-4 py-2 text-sm font-semibold"
            >
              {t("jobs:filter.done", { defaultValue: "Done" })}
            </button>
          </div>
        </div>
      </div>
      {/* Default Filters UI */}
      <div className="ui-surface hidden flex-wrap justify-between gap-4 p-3 md:flex">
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
                className="ui-input p-2 text-sm"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableRoles.map((role) => (
                  <option key={role} value={role}>
                    {getRoleLabel(role)}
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
                className="ui-input p-2 text-sm"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableSeniorities.map((seniority) => (
                  <option key={seniority} value={seniority}>
                    {t(`jobs:templates.levels.${seniority}`, {
                      defaultValue: seniority,
                    })}
                  </option>
                ))}
              </select>
            </div>
            <fieldset className="flex flex-col justify-between gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.remote")}
              </legend>
              <div className="flex gap-2">
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1 p-2 px-4 focus-within:ring-2 ${filters.remote === null ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="all"
                    checked={filters.remote === null}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: null })
                    }
                    className="sr-only"
                  />
                  <span className="text-sm">{t("jobs:filter.all")}</span>
                </label>
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1 p-2 px-4 focus-within:ring-2 ${filters.remote === true ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="remote"
                    checked={filters.remote === true}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: true })
                    }
                    className="sr-only"
                  />
                  <span className="text-sm">{t("jobs:filter.remote")}</span>
                </label>
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1 p-2 px-4 focus-within:ring-2 ${filters.remote === false ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="local"
                    checked={filters.remote === false}
                    onChange={() =>
                      onFilterChange({ ...filters, remote: false })
                    }
                    className="sr-only"
                  />
                  <span className="text-sm">{t("jobs:filter.onSite")}</span>
                </label>
              </div>
            </fieldset>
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
                className="ui-input p-2 text-sm"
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
            <fieldset className="flex flex-col justify-between gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.order")}
              </legend>
              <div className="flex gap-2">
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1.5 p-2 px-3 focus-within:ring-2 ${sort.order === "desc" ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder"
                    value="desc"
                    checked={sort.order === "desc"}
                    onChange={() => onSortChange({ ...sort, order: "desc" })}
                    aria-label={t("jobs:filter.descending")}
                    className="sr-only"
                  />
                  <ArrowDownWideNarrow className="h-4 w-4" aria-hidden="true" />
                  <span className="text-sm">
                    {t("jobs:filter.descendingShort", { defaultValue: "Desc" })}
                  </span>
                </label>
                <label
                  className={`focus-within:ring-accent flex cursor-pointer items-center gap-1.5 p-2 px-3 focus-within:ring-2 ${sort.order === "asc" ? "ui-button-primary" : "ui-button-secondary"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder"
                    value="asc"
                    checked={sort.order === "asc"}
                    onChange={() => onSortChange({ ...sort, order: "asc" })}
                    aria-label={t("jobs:filter.ascending")}
                    className="sr-only"
                  />
                  <ArrowUpWideNarrow className="h-4 w-4" aria-hidden="true" />
                  <span className="text-sm">
                    {t("jobs:filter.ascendingShort", { defaultValue: "Asc" })}
                  </span>
                </label>
              </div>
            </fieldset>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onFilterChange({ role: "", seniority: "", remote: null });
            onSortChange({ by: "none", order: "desc" });
          }}
          className="ui-button-secondary flex cursor-pointer items-center gap-2 self-end p-2 px-4 text-sm"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>{t("jobs:filter.reset")}</span>
        </button>
      </div>
    </>
  );
};

export default JobFilters;
