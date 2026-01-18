import { t } from "i18next";

const StorageWarning = ({
  handleReadAlert,
}: {
  handleReadAlert: () => void;
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5">
      <div className="flex max-w-md flex-col gap-4 rounded bg-slate-800 p-6 shadow-lg shadow-black/50">
        <h2 className="text-lg font-bold text-white">
          {t("common.storageWarning")}
        </h2>
        <p className="text-sm text-pretty text-slate-300">
          {t("common.storageWarningMsg")}
        </p>
        <button
          onClick={handleReadAlert}
          className="bg-button text-button-text cursor-pointer rounded px-4 py-2 font-bold shadow-lg transition-all hover:brightness-110 active:scale-95"
        >
          {t("common.understand")}
        </button>
      </div>
    </div>
  );
};

export default StorageWarning;
