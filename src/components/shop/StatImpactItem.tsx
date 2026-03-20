import { ArrowBigUpDash } from "lucide-react";
import { useTranslation } from "react-i18next";

const StatImpactItem = ({
  statKey,
  statValue,
}: {
  statKey: string;
  statValue: number;
}) => {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-1">
      <ArrowBigUpDash className="text-xp h-5 w-5" />
      <span className="text-xs">
        {t(`stats.${statKey}`)}: +{statValue}
      </span>
    </div>
  );
};

export default StatImpactItem;
