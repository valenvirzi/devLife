import { useTranslation } from "react-i18next";

const StorageWarning = ({
  handleReadAlert,
}: {
  handleReadAlert: () => void;
}) => {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5">
      <div className="bg-background flex max-w-md flex-col gap-4 rounded p-6">
        <h2 className="text-text text-lg font-bold">
          {t("common.storageWarning")}
        </h2>
        <p className="text-text text-sm text-pretty">
          {t("common.storageWarningMsg")}
        </p>
        <button
          onClick={handleReadAlert}
          className="bg-button text-button-text cursor-pointer rounded px-4 py-2 font-bold transition-all hover:brightness-110 active:scale-95"
        >
          {t("common.understand")}
        </button>
      </div>
    </div>
  );
};

export default StorageWarning;
