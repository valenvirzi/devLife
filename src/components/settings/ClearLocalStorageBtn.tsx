import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Modal } from "../modals";

const ClearLocalStorageBtn = () => {
  const { t } = useTranslation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [typedValue, setTypedValue] = useState("");

  const keyword = t("settings.data.clearKeyword");
  const isConfirmed =
    typedValue.trim().toLocaleUpperCase() === keyword.toLocaleUpperCase();

  const handleClose = () => {
    setIsConfirmOpen(false);
    setTypedValue("");
  };

  const handleConfirmClear = () => {
    if (!isConfirmed) return;
    handleClose();
    localStorage.clear();
    window.location.reload();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsConfirmOpen(true)}
        className="ui-button-danger flex min-h-11 cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
      >
        <Trash2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>{t("common.clearLocalStorage")}</span>
      </button>
      <Modal
        isOpen={isConfirmOpen}
        onClose={handleClose}
        title={t("common.clearLocalStorageTitle")}
        size="sm"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="text-error mt-0.5 h-5 w-5 shrink-0"
            aria-hidden="true"
          />
          <p className="text-text-muted text-sm whitespace-pre-line text-pretty">
            {t("common.clearLocalStorageConfirm")}
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="clear-all-confirm-input"
            className="text-sm font-medium"
          >
            {t("settings.data.clearTypePrompt", { keyword })}
          </label>
          <input
            id="clear-all-confirm-input"
            type="text"
            autoComplete="off"
            value={typedValue}
            onChange={(event) => setTypedValue(event.target.value)}
            placeholder={keyword}
            className="ui-surface border-border bg-surface text-text min-h-11 w-full px-3 py-2 text-sm"
          />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="ui-button-secondary min-h-11 cursor-pointer px-4 py-2 text-sm font-semibold"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={!isConfirmed}
            onClick={handleConfirmClear}
            className="ui-button-danger min-h-11 cursor-pointer px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("common.clearLocalStorage")}
          </button>
        </div>
      </Modal>
    </>
  );
};

export default ClearLocalStorageBtn;
