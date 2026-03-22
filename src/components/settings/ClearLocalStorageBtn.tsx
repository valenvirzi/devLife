import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

const ClearLocalStorageBtn = () => {
  const { t } = useTranslation();

  const handleClick = () => {
    if (confirm(t("common.clearLocalStorageConfirm"))) {
      localStorage.clear();
      window.location.reload();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="bg-error/30 text-error hover:bg-error/20 flex cursor-pointer items-center justify-center gap-2 rounded-sm p-4 transition-all active:scale-95"
    >
      <Trash2 className="h-6 w-6" />
      <span>{t("common.clearLocalStorage")}</span>
    </button>
  );
};

export default ClearLocalStorageBtn;