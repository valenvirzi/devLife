import { useState } from "react";
import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import { ConfirmModal } from "../modals";

const DropCourseBtn = () => {
  const { t } = useTranslation();
  const { dropCurrentCourse } = useGameStore();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleConfirmDrop = () => {
    setIsConfirmOpen(false);
    const result = dropCurrentCourse();
    if (result.success) {
      toast.success(t("courses:courses.dropped"));
    } else {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
    }
  };

  const handleCancelDrop = () => {
    setIsConfirmOpen(false);
    toast.info(t("courses:courses.dropCancelled"));
  };

  return (
    <>
      <button
        className="border-error text-error bg-error/20 flex cursor-pointer items-center justify-center gap-1 rounded-sm border p-1"
        onClick={() => setIsConfirmOpen(true)}
        type="button"
      >
        <Ban className="h-4 w-4" />
        <span className="text-xs">{t("courses:courses.dropCourse")}</span>
      </button>
      <ConfirmModal
        isOpen={isConfirmOpen}
        title={t("courses:courses.dropCourseTitle")}
        message={t("courses:courses.dropCourseConfirm")}
        confirmLabel={t("courses:courses.dropCourse")}
        variant="danger"
        onConfirm={handleConfirmDrop}
        onCancel={handleCancelDrop}
      />
    </>
  );
};

export default DropCourseBtn;
