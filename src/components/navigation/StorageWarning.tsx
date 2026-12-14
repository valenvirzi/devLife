import { useTranslation } from "react-i18next";
import { Modal } from "../modals";

const StorageWarning = ({
  handleReadAlert,
}: {
  handleReadAlert: () => void;
}) => {
  const { t } = useTranslation();
  return (
    <Modal
      isOpen={true}
      onClose={handleReadAlert}
      title={t("common.storageWarning")}
      size="md"
    >
      <p className="text-text-muted text-sm text-pretty">
        {t("common.storageWarningMsg")}
      </p>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleReadAlert}
          className="ui-button-primary cursor-pointer px-4 py-2 text-sm font-bold"
        >
          {t("common.understand")}
        </button>
      </div>
    </Modal>
  );
};

export default StorageWarning;
