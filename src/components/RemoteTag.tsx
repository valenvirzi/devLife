import { useTranslation } from "react-i18next";

const RemoteTag = () => {
  const { t } = useTranslation();
  return (
    <div className="border-success/50 bg-success/15 grid content-center rounded border px-2 py-1 pb-1.5">
      <span className="text-success text-xs leading-none">
        {t("jobs:jobs.remote")}
      </span>
    </div>
  );
};

export default RemoteTag;
