import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  ENERGY_ITEMS,
  FOCUS_ITEMS,
  LEARNING_ITEMS,
  PROGRAMMING_ITEMS,
  SOFT_ITEMS,
} from "../gameEngine/itemsGeneration";
import ShopItemListSection from "../components/shop/ShopItemListSection";

export const Route = createFileRoute("/shop")({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <main className="flex flex-col gap-3 px-5 py-4">
      <h2 className="text-xl font-bold">{t("shop:shop.itemShop")}</h2>
      <ShopItemListSection title="energy" itemsList={ENERGY_ITEMS} />
      <ShopItemListSection title="focus" itemsList={FOCUS_ITEMS} />
      <ShopItemListSection title="programming" itemsList={PROGRAMMING_ITEMS} />
      <ShopItemListSection title="softSkills" itemsList={SOFT_ITEMS} />
      <ShopItemListSection title="learning" itemsList={LEARNING_ITEMS} />
    </main>
  );
}
