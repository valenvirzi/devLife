import { useState } from "react";
import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { ConfirmModal } from "../modals";

const DropCourseBtn = () => {
  const { t } = useTranslation();
  const { dropCurrentCourse } = useGameStore();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleConfirmDrop = () => {
    setIsConfirmOpen(false);
    dropCurrentCourse();
  };

  const handleCancelDrop = () => {
    setIsConfirmOpen(false);
  };

  return (
    <>
      <button
        className="ui-button-danger flex min-h-11 cursor-pointer items-center justify-center gap-1 px-3"
        onClick={() => setIsConfirmOpen(true)}
        type="button"
      >
        <Ban className="h-4 w-4" aria-hidden="true" />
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
