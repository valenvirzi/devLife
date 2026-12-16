import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";

/**
 * The storage warning text (GDD 06 · Settings, Help). It stays here for good,
 * so it is never lost. Until the player acknowledges it, the card is styled as a
 * warning and offers the acknowledge button (the setup screen shows it once too).
 */
const StorageNotice = () => {
  const { t } = useTranslation();
  const hasReadStorageWarning = useGameStore(
    (state) => state.hasReadStorageWarning,
  );
  const setHasReadStorageWarning = useGameStore(
    (state) => state.setHasReadStorageWarning,
  );

  return (
    <section
      aria-labelledby="storage-notice-title"
      className={`ui-surface flex flex-col gap-3 p-4 ${
        hasReadStorageWarning ? "" : "border-warning"
      }`}
    >
      <div className="flex items-center gap-2">
        <TriangleAlert
          className={`h-5 w-5 shrink-0 ${hasReadStorageWarning ? "text-text-muted" : "text-warning"}`}
          aria-hidden="true"
        />
        <h3 id="storage-notice-title" className="font-bold">
          {t("common.storageWarning")}
        </h3>
      </div>
      <p className="text-text-muted text-sm text-pretty">
        {t("common.storageWarningMsg")}
      </p>
      {!hasReadStorageWarning && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setHasReadStorageWarning(true)}
            className="ui-button-primary cursor-pointer px-4 py-2 text-sm font-bold"
          >
            {t("common.understand")}
          </button>
        </div>
      )}
    </section>
  );
};

export default StorageNotice;
