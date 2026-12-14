import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "../modals";

const ClearLocalStorageBtn = () => {
  const { t } = useTranslation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleConfirmClear = () => {
    setIsConfirmOpen(false);
    localStorage.clear();
    window.location.reload();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsConfirmOpen(true)}
        className="ui-button-danger flex cursor-pointer items-center justify-center gap-2 p-4"
      >
        <Trash2 className="h-6 w-6" />
        <span>{t("common.clearLocalStorage")}</span>
      </button>
      <ConfirmModal
        isOpen={isConfirmOpen}
        title={t("common.clearLocalStorageTitle")}
        message={t("common.clearLocalStorageConfirm")}
        confirmLabel={t("common.clearLocalStorage")}
        variant="danger"
        onConfirm={handleConfirmClear}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </>
  );
};

export default ClearLocalStorageBtn;