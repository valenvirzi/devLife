import { createFileRoute } from "@tanstack/react-router";
import { useGameStore } from "../store/useGameStore";
import JobOfferCard from "../components/JobOfferCard";
import {
  AlertTriangle,
  ArrowDownNarrowWide,
  ArrowDownWideNarrow,
  BookMarked,
  RotateCcw,
  Search,
  SlidersHorizontal,
  TextSearch,
  X,
} from "lucide-react";
import { useState } from "react";
import { t } from "i18next";
import {
  filterJobs,
  getUniqueValues,
  sortJobs,
} from "../gameEngine/filterAndSortJobs";

export const Route = createFileRoute("/job")({
  component: RouteComponent,
});

function RouteComponent() {
  const [showBookmarked, setShowBookmarked] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [roleFilter, setRoleFilter] = useState("");
  const [seniorityFilter, setSeniorityFilter] = useState("");
  const [remoteFilter, setRemoteFilter] = useState<boolean | null>(null);
  const [sortBy, setSortBy] = useState("none");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const {
    player,
    currentJobSearchTries,
    availableJobs,
    updateJobSearchResults,
  } = useGameStore();

  const availableRoles = getUniqueValues(availableJobs, "title");
  const availableSeniorities = getUniqueValues(availableJobs, "seniorityLevel");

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

  const toggleShowFilters = () => {
    setShowFilters(!showFilters);
  };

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
      {/* Filter & Sort Controls */}
      <button
        className="bg-button/5 border-button flex items-center gap-2 rounded-sm border p-2 px-3"
        onClick={toggleShowFilters}
        type="button"
      >
        <SlidersHorizontal />
        <span>Filters & Sort</span>
      </button>
      {showFilters && (
        <div
          className="animate-fade-in-down fixed top-0 right-0 bottom-0 left-0 z-30 flex flex-col justify-end gap-3 bg-black/40"
          onClick={toggleShowFilters}
        >
          <div className="bg-background flex w-full flex-col gap-3 rounded-t-md px-5 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal />
                <h4>Filters & Sort</h4>
              </div>
              <button
                className="border-button text-button-text bg-button flex items-center justify-center rounded-sm border"
                onClick={toggleShowFilters}
                type="button"
              >
                <X />
              </button>
            </div>
            {/* TODO: Wrap each section (filters & sort by) on a section tag */}
            <h4 className="text-text-muted text-sm font-semibold uppercase">
              Filters
            </h4>
            {/* Role Filter */}
            <div className="flex flex-col gap-1">
              <label htmlFor="role-filter" className="text-xs font-semibold">
                {t("jobs:filter.role")} {/* Add to i18n */}
              </label>
              <select
                id="role-filter"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="border-button rounded-sm border bg-transparent p-2 text-sm outline-none"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableRoles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            {/* Seniority Filter */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="seniority-filter"
                className="text-xs font-semibold"
              >
                {t("jobs:filter.seniority")}
              </label>
              <select
                id="seniority-filter"
                value={seniorityFilter}
                onChange={(e) => setSeniorityFilter(e.target.value)}
                className="border-button rounded-sm border bg-transparent p-2 text-sm outline-none"
              >
                <option value="">{t("jobs:filter.all")}</option>
                {availableSeniorities.map((seniority) => (
                  <option key={seniority} value={seniority}>
                    {seniority}
                  </option>
                ))}
              </select>
            </div>

            {/* Remote Filter */}
            <div className="flex flex-col gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.remote")}
              </legend>
              <div className="flex gap-3">
                <label
                  className={`border-button flex items-center gap-1 rounded-sm border p-2 px-4 ${remoteFilter === null ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="all"
                    checked={remoteFilter === null}
                    onChange={() => setRemoteFilter(null)}
                    className="hidden cursor-pointer"
                  />
                  <span className="text-sm">{t("jobs:filter.all")}</span>
                </label>
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-4 ${remoteFilter === true ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="remote"
                    checked={remoteFilter === true}
                    onChange={() => setRemoteFilter(true)}
                    className="hidden cursor-pointer"
                  />
                  <span className="text-sm">{t("jobs:filter.remote")}</span>
                </label>
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-4 ${remoteFilter === false ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="remote"
                    value="local"
                    checked={remoteFilter === false}
                    onChange={() => setRemoteFilter(false)}
                    className="hidden cursor-pointer"
                  />
                  <span className="text-sm">{t("jobs:filter.onSite")}</span>
                </label>
              </div>
            </div>
            <h4 className="text-text-muted text-sm font-semibold uppercase">
              Sort by
            </h4>
            {/* Sort */}
            <div className="flex flex-col gap-1">
              <label htmlFor="sort-by" className="text-xs font-semibold">
                {t("jobs:filter.sortBy")}
              </label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="border-button rounded-sm border bg-transparent p-2 text-sm outline-none"
              >
                <option value="none">{t("jobs:filter.none")}</option>
                <option value="salary">{t("jobs:filter.salary")}</option>
                <option value="mentalImpact">
                  {t("jobs:filter.mentalImpact")}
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
            {/* Sort Order */}
            <div className="flex flex-col gap-1">
              <legend className="text-xs font-semibold">
                {t("jobs:filter.order")}
              </legend>
              <div className="flex gap-3">
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-3 ${sortOrder === "asc" ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder"
                    value="asc"
                    checked={sortOrder === "asc"}
                    onChange={() => setSortOrder("asc")}
                    className="hidden cursor-pointer"
                  />
                  <ArrowDownNarrowWide />
                </label>
                <label
                  className={`border-button checked:bg-button flex items-center gap-1 rounded-sm border p-2 px-3 ${sortOrder === "desc" ? "bg-button" : "bg-button/20"}`}
                >
                  <input
                    type="radio"
                    name="sortOrder"
                    value="desc"
                    checked={sortOrder === "desc"}
                    onChange={() => setSortOrder("desc")}
                    className="hidden cursor-pointer"
                  />
                  <ArrowDownWideNarrow />
                </label>
              </div>
            </div>

            {/* Reset Button */}
            <button
              onClick={() => {
                setRoleFilter("");
                setSeniorityFilter("");
                setRemoteFilter(null);
                setSortBy("none");
              }}
              className="bg-button text-button-text flex items-center gap-2 self-end rounded-sm p-2 px-4 text-sm hover:brightness-110"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t("jobs:filter.reset")}</span>
            </button>
          </div>
        </div>
      )}
      <div className="border-button bg-button/5 flex flex-wrap gap-3 rounded-sm border p-3">
        {/* Role Filter */}
        <div className="flex flex-col gap-1">
          <label htmlFor="role-filter" className="text-xs font-semibold">
            {t("jobs:filter.role")} {/* Add to i18n */}
          </label>
          <select
            id="role-filter"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border-button rounded-sm border bg-transparent px-2 py-1 text-sm outline-none"
          >
            <option value="">{t("jobs:filter.all")}</option>
            {availableRoles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>

        {/* Seniority Filter */}
        <div className="flex flex-col gap-1">
          <label htmlFor="seniority-filter" className="text-xs font-semibold">
            {t("jobs:filter.seniority")}
          </label>
          <select
            id="seniority-filter"
            value={seniorityFilter}
            onChange={(e) => setSeniorityFilter(e.target.value)}
            className="border-button rounded-sm border bg-transparent px-2 py-1 text-sm outline-none"
          >
            <option value="">{t("jobs:filter.all")}</option>
            {availableSeniorities.map((seniority) => (
              <option key={seniority} value={seniority}>
                {seniority}
              </option>
            ))}
          </select>
        </div>

        {/* Remote Filter */}
        <fieldset className="flex flex-col gap-1">
          <legend className="text-xs font-semibold">
            {t("jobs:filter.remote")}
          </legend>
          <div className="flex gap-3">
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="remote"
                value="all"
                checked={remoteFilter === null}
                onChange={() => setRemoteFilter(null)}
                className="cursor-pointer"
              />
              <span className="text-sm">{t("jobs:filter.all")}</span>
            </label>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="remote"
                value="remote"
                checked={remoteFilter === true}
                onChange={() => setRemoteFilter(true)}
                className="cursor-pointer"
              />
              <span className="text-sm">{t("jobs:filter.remote")}</span>
            </label>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="remote"
                value="local"
                checked={remoteFilter === false}
                onChange={() => setRemoteFilter(false)}
                className="cursor-pointer"
              />
              <span className="text-sm">{t("jobs:filter.onSite")}</span>
            </label>
          </div>
        </fieldset>

        {/* Sort */}
        <div className="flex flex-col gap-1">
          <label htmlFor="sort-by" className="text-xs font-semibold">
            {t("jobs:filter.sortBy")}
          </label>
          <select
            id="sort-by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border-button rounded-sm border bg-transparent px-2 py-1 text-sm outline-none"
          >
            <option value="none">{t("jobs:filter.none")}</option>
            <option value="salary">{t("jobs:filter.salary")}</option>
            <option value="mentalImpact">
              {t("jobs:filter.mentalImpact")}
            </option>
            <option value="energyImpact">
              {t("jobs:filter.energyImpact")}
            </option>
            <option value="xpBonus">{t("jobs:filter.xpBonus")}</option>
            <option value="applicants">{t("jobs:filter.applicants")}</option>
          </select>
        </div>
        {/* Sort Order */}
        <fieldset className="flex flex-col gap-1">
          <legend className="text-xs font-semibold">
            {t("jobs:filter.order")}
          </legend>
          <div className="flex gap-3">
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="sortOrder"
                value="asc"
                checked={sortOrder === "asc"}
                onChange={() => setSortOrder("asc")}
                className="cursor-pointer"
              />
              <span className="text-sm">{t("jobs:filter.ascending")}</span>
            </label>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="sortOrder"
                value="desc"
                checked={sortOrder === "desc"}
                onChange={() => setSortOrder("desc")}
                className="cursor-pointer"
              />
              <span className="text-sm">{t("jobs:filter.descending")}</span>
            </label>
          </div>
        </fieldset>

        {/* Reset Button */}
        <button
          onClick={() => {
            setRoleFilter("");
            setSeniorityFilter("");
            setRemoteFilter(null);
            setSortBy("none");
          }}
          className="border-button bg-button/10 text-button self-end rounded-sm border px-2 py-1 text-xs font-semibold hover:brightness-110"
        >
          {t("jobs:filter.reset")}
        </button>
      </div>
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
