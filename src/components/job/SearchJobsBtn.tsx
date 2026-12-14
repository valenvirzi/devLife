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
      className={`ui-button-primary flex w-full items-center justify-center gap-2 px-4 py-2 font-semibold ${currentJobSearchTries >= player.maxJobSearchTries ? "cursor-not-allowed" : "cursor-pointer"}`}
      type="button"
      onClick={handleUpdateJobs}
    >
      <Search className="h-4 w-4" />
      <span>{t("jobs:jobs.searchJobs")}</span>
      <div
        className={`flex items-center rounded-sm border border-current p-0.5 px-1 text-xs ${currentJobSearchTries >= player.maxJobSearchTries ? "gap-1" : ""}`}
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
