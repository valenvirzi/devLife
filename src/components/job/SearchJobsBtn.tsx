import { useTranslation } from "react-i18next";
import { AlertTriangle, Search } from "lucide-react";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";

const SearchJobsBtn = () => {
  const { t } = useTranslation();
  const { player, currentJobSearchTries, updateJobSearchResults } =
    useGameStore();

  const handleUpdateJobs = () => {
    const result = updateJobSearchResults(player);
    if (!result.success) {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
    }
  };

  return (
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
  );
};

export default SearchJobsBtn;
