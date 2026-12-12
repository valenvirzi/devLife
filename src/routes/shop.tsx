import { createFileRoute } from "@tanstack/react-router";
import { Repeat } from "lucide-react";
import { useTranslation } from "react-i18next";
import ConsumablesInventoryStrip from "../components/shop/ConsumablesInventoryStrip";
import ShopItemListSection from "../components/shop/ShopItemListSection";
import {
  COMMUTE_ITEMS,
  CONSUMABLE_ITEMS,
  ENERGY_ITEMS,
  FOCUS_ITEMS,
  HOUSING_ITEMS,
  LEARNING_ITEMS,
  PROGRAMMING_ITEMS,
  SOFT_ITEMS,
} from "../gameEngine/itemsGeneration";
import { getActiveLifestyleItem } from "../gameEngine/shopEngine";
import { calculateWeeklyExpenseBreakdown } from "../gameEngine/weeklyExpenses";
import { useGameStore } from "../store/useGameStore";

export const Route = createFileRoute("/shop")({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  const player = useGameStore((state) => state.player);

  const { baseExpenses, weeklyUpkeep, totalExpenses } =
    calculateWeeklyExpenseBreakdown(player);
  const activeHousing = getActiveLifestyleItem(player, "housing");
  const activeCommute = getActiveLifestyleItem(player, "commute");

  const activeHousingBadge = activeHousing
    ? t("shop:shop.activeSlotLabel", {
        name: t(`shop:items.${activeHousing.id}.name`, {
          defaultValue: activeHousing.name,
        }),
      })
    : t("shop:shop.baselineFreeLabel");

  const activeCommuteBadge = activeCommute
    ? t("shop:shop.activeSlotLabel", {
        name: t(`shop:items.${activeCommute.id}.name`, {
          defaultValue: activeCommute.name,
        }),
      })
    : t("shop:shop.baselineFreeLabel");

  return (
    <main className="flex flex-col gap-5 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{t("shop:shop.itemShop")}</h2>
        <div className="bg-surface border-border flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs">
          <Repeat className="text-warning h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-text-muted">
            {t("shop:shop.weeklyBurnSummary", {
              base: baseExpenses,
              upkeep: weeklyUpkeep,
              total: totalExpenses,
            })}
          </span>
        </div>
      </div>

      <ConsumablesInventoryStrip context="shop" />

      <ShopItemListSection
        title="consumables"
        subtitle={t("shop:shop.consumablesSubtitle")}
        itemsList={CONSUMABLE_ITEMS}
      />

      <hr className="border-border" />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-lg font-bold">{t("shop:shop.lifestyle")}</h3>
          <p className="text-text-muted text-xs">
            {t("shop:shop.lifestyleSubtitle")}
          </p>
        </div>

        <ShopItemListSection
          title="housing"
          itemsList={HOUSING_ITEMS}
          badgeText={activeHousingBadge}
        />

        <ShopItemListSection
          title="commute"
          itemsList={COMMUTE_ITEMS}
          badgeText={activeCommuteBadge}
        />
      </div>

      <hr className="border-border" />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-lg font-bold">{t("shop:shop.passiveItems")}</h3>
          <p className="text-text-muted text-xs">
            {t("shop:shop.passiveItemsSubtitle")}
          </p>
        </div>

        <ShopItemListSection title="energy" itemsList={ENERGY_ITEMS} />
        <ShopItemListSection title="focus" itemsList={FOCUS_ITEMS} />
        <ShopItemListSection
          title="programming"
          itemsList={PROGRAMMING_ITEMS}
        />
        <ShopItemListSection title="softSkills" itemsList={SOFT_ITEMS} />
        <ShopItemListSection title="learning" itemsList={LEARNING_ITEMS} />
      </div>
    </main>
  );
}
