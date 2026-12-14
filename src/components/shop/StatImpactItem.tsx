import { ArrowBigDownDash, ArrowBigUpDash } from "lucide-react";
import { useTranslation } from "react-i18next";

const StatImpactItem = ({
  statKey,
  statValue,
}: {
  statKey: string;
  statValue: number;
}) => {
  const { t } = useTranslation();
  const isNegative = statValue < 0;

  return (
    <li className="flex items-center gap-1">
      {isNegative ? (
        <ArrowBigDownDash
          className="text-error h-4 w-4 shrink-0"
          aria-hidden="true"
        />
      ) : (
        <ArrowBigUpDash
          className="text-xp h-4 w-4 shrink-0"
          aria-hidden="true"
        />
      )}
      <span className={`text-xs ${isNegative ? "text-error" : ""}`}>
        {t(`stats.${statKey}`)}: {isNegative ? statValue : `+${statValue}`}
      </span>
    </li>
  );
};

export default StatImpactItem;
