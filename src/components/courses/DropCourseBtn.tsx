import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";

const DropCourseBtn = () => {
  const { t } = useTranslation();
  const { dropCurrentCourse } = useGameStore();

  const handleDropCourse = () => {
    if (
      !confirm(
        t(
          "Are you sure you want to drop your current course? All progress will be lost.",
        ),
      )
    ) {
      toast.info(t("courses:courses.dropCancelled"));
      return;
    }

    const result = dropCurrentCourse();
    if (result.success) {
      toast.success(t("courses:courses.dropped"));
    } else {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
    }
  };

  return (
    <button
      className="border-error text-error bg-error/20 flex cursor-pointer items-center justify-center gap-1 rounded-sm border p-1"
      onClick={handleDropCourse}
      type="button"
    >
      <Ban className="h-4 w-4" />
      <span className="text-xs">{t("courses:courses.dropCourse")}</span>
    </button>
  );
};

export default DropCourseBtn;
