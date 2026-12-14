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
      className={`flex cursor-pointer items-center gap-1 p-1.5 font-medium ${
        showBookmarked ? "ui-button-primary" : "ui-button-secondary"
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
