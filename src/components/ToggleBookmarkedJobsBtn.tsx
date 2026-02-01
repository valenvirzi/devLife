import { useTranslation } from "react-i18next";
import { BookMarked } from "lucide-react";

const ToggleBookmarkedJobsBtn = ({
  showBookmarked,
  handleShowBookmarkedJobs,
}: {
  showBookmarked: boolean;
  handleShowBookmarkedJobs: VoidFunction;
}) => {
  const { t } = useTranslation();
  return (
    <button
      className={`border-button text-button-text flex cursor-pointer items-center gap-1 rounded-sm border p-1.5 font-medium transition-all hover:brightness-110 active:scale-95 ${
        showBookmarked ? "bg-button" : "bg-button/10"
      }`}
      type="button"
      onClick={handleShowBookmarkedJobs}
    >
      <BookMarked className="h-4 w-4" />
      <span className="text-xs">{t("jobs:jobs.bookmarks")}</span>
    </button>
  );
};

export default ToggleBookmarkedJobsBtn;
