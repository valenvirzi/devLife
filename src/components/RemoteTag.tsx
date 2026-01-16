import { useTranslation } from "react-i18next";

const RemoteTag = () => {
  const { t } = useTranslation();
  return (
    <div className="grid content-center rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 pb-1.5">
      <span className="text-xs leading-none text-emerald-400">
        {t("jobs:jobs.remote")}
      </span>
    </div>
  );
};

export default RemoteTag;
