import { ChevronsUp } from "lucide-react";
import { useTranslation } from "react-i18next";

interface MainStatRecoveryCardProps {
  border: string;
  recovery: number;
}

export default function MainStatRecoveryCard({
  border,
  recovery,
}: MainStatRecoveryCardProps) {
  const { t } = useTranslation();

  return (
    <article
      className={`${border} relative mt-2 flex items-center justify-center rounded-lg border p-4`}
    >
      <div className="bg-background absolute -top-3 left-2 flex items-center gap-1 px-2 font-semibold">
        <ChevronsUp className="h-4 w-4" />
      </div>
      <div className="flex items-center justify-center">
        <span className="text-lg font-semibold">{recovery}</span>
        <span className="text-text-muted">/{t("common.week")}</span>
      </div>
    </article>
  );
}
