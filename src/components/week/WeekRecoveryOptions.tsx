import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import DecompressButton from "../DecompressButton";
import ConsumablesInventoryStrip from "../shop/ConsumablesInventoryStrip";
import { dismissWeekRecap } from "../../week/weekSequence";

/**
 * Ways out of a warning week (GDD 05 · fair pressure): Decompress, owned
 * consumables, and selling or downgrading a purchase in the Shop.
 */
export default function WeekRecoveryOptions() {
  const { t } = useTranslation();

  return (
    <section aria-label={t("weekRecap.recoveryTitle")} className="flex flex-col gap-2">
      <h3 className="text-text-muted text-xs font-semibold tracking-wider uppercase">
        {t("weekRecap.recoveryTitle")}
      </h3>
      <DecompressButton />
      <ConsumablesInventoryStrip context="dashboard" />
      <Link
        to="/shop"
        onClick={dismissWeekRecap}
        className="ui-button-secondary flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm"
      >
        <span className="min-w-0">{t("weekRecap.recoverySellDowngrade")}</span>
        <span className="text-accent shrink-0 font-bold">
          {t("weekRecap.recoveryGoShop")} →
        </span>
      </Link>
    </section>
  );
}
