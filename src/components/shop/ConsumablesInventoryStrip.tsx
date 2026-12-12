import { Link } from "@tanstack/react-router";
import { Backpack, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ConsumableItem } from "../../gameEngine/interfaces/Item";
import { CONSUMABLE_ITEMS } from "../../gameEngine/itemsGeneration";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import ShopItemVisual from "./ShopItemVisual";

interface ConsumablesInventoryStripProps {
  context: "dashboard" | "shop";
}

function formatConsumeDeltas(
  energyDelta: number,
  focusDelta: number,
  energyLabel: string,
  focusLabel: string,
): string {
  const parts: string[] = [];
  if (energyDelta !== 0) {
    parts.push(`${energyDelta > 0 ? "+" : ""}${energyDelta} ${energyLabel}`);
  }
  if (focusDelta !== 0) {
    parts.push(`${focusDelta > 0 ? "+" : ""}${focusDelta} ${focusLabel}`);
  }
  return parts.join(", ");
}

function formatEffectPreview(
  item: ConsumableItem,
  energyLabel: string,
  focusLabel: string,
): string {
  const parts: string[] = [];
  const energy = item.consumeEffect.currentEnergy ?? 0;
  const focus = item.consumeEffect.currentFocus ?? 0;
  if (energy !== 0) {
    parts.push(`${energy > 0 ? "+" : ""}${energy} ${energyLabel}`);
  }
  if (focus !== 0) {
    parts.push(`${focus > 0 ? "+" : ""}${focus} ${focusLabel}`);
  }
  return parts.join(" · ");
}

const ConsumablesInventoryStrip = ({
  context,
}: ConsumablesInventoryStripProps) => {
  const { t } = useTranslation();
  const ownedConsumables = useGameStore(
    (state) => state.player.ownedConsumableItems,
  );
  const consumeItem = useGameStore((state) => state.consumeItem);

  const ownedEntries = CONSUMABLE_ITEMS.map((item) => ({
    item,
    quantity: ownedConsumables[item.id] ?? 0,
  })).filter((entry) => entry.quantity > 0);

  const totalCount = ownedEntries.reduce((sum, entry) => sum + entry.quantity, 0);

  const handleUseConsumable = (item: ConsumableItem) => {
    const itemName = t(`shop:items.${item.id}.name`, {
      defaultValue: item.name,
    });
    const result = consumeItem(item);
    if (!result.success) {
      toast.error(t(`errors:${result.error}`));
      return;
    }

    const deltasText = formatConsumeDeltas(
      result.energyDelta,
      result.focusDelta,
      t("stats.energy"),
      t("stats.focus"),
    );

    toast.success(
      deltasText
        ? t("shop:shop.consumableUsedWithDelta", {
            name: itemName,
            deltas: deltasText,
          })
        : t("shop:shop.consumableUsedNoChange", {
            name: itemName,
          }),
    );
  };

  return (
    <section
      aria-label={t("shop:shop.inventoryStripTitle")}
      className="bg-surface border-border flex flex-col gap-2.5 rounded-lg border p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Backpack
            className="text-warning h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <h3 className="text-text-muted text-xs font-semibold tracking-wider uppercase">
            {t("shop:shop.inventoryStripTitle")}
          </h3>
        </div>
        <span className="bg-background/70 border-border text-text-muted rounded-full border px-2 py-0.5 text-[11px] font-semibold">
          {t("shop:shop.inventoryCount", { count: totalCount })}
        </span>
      </div>

      {ownedEntries.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-text-muted">
            {context === "shop"
              ? t("shop:shop.inventoryEmptyShop")
              : t("shop:shop.inventoryEmptyDashboard")}
          </p>
          {context === "dashboard" && (
            <Link
              to="/shop"
              className="text-accent hover:underline inline-flex items-center gap-1 font-semibold"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              {t("shop:shop.visitShop")}
            </Link>
          )}
        </div>
      ) : (
        <ul className="flex items-stretch gap-2 overflow-x-auto pb-1">
          {ownedEntries.map(({ item, quantity }) => {
            const itemName = t(`shop:items.${item.id}.name`, {
              defaultValue: item.name,
            });
            const effectPreview = formatEffectPreview(
              item,
              t("stats.energy"),
              t("stats.focus"),
            );

            return (
              <li key={item.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => handleUseConsumable(item)}
                  aria-label={t("shop:shop.useConsumableAria", {
                    name: itemName,
                    count: quantity,
                    effect: effectPreview,
                  })}
                  className="bg-background/70 border-border hover:border-accent flex cursor-pointer items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-all hover:brightness-110 active:scale-95"
                >
                  <ShopItemVisual item={item} alt={itemName} size="compact" />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold whitespace-nowrap">
                        {itemName}
                      </span>
                      <span className="bg-warning/20 text-warning rounded-full px-1.5 py-0.2 text-[10px] font-bold">
                        ×{quantity}
                      </span>
                    </div>
                    <span className="text-text-muted text-[11px] whitespace-nowrap">
                      {effectPreview}
                    </span>
                  </div>
                  <span className="bg-button text-button-text ml-1 rounded-sm px-2 py-1 text-[11px] font-bold">
                    {t("shop:shop.use")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ConsumablesInventoryStrip;
