import { useState } from "react";
import {
  CheckCircle2,
  Coins,
  Repeat,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ShopItem } from "../../gameEngine/interfaces/Item";
import {
  LIFESTYLE_DOWNGRADE_FOCUS_PENALTY,
  getActiveLifestyleItem,
  getItemResaleValue,
} from "../../gameEngine/shopEngine";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import { ConfirmModal } from "../modals";
import ShopItemVisual from "./ShopItemVisual";
import StatImpactItem from "./StatImpactItem";

const ShopItemCard = ({ item }: { item: ShopItem }) => {
  const player = useGameStore((state) => state.player);
  const buyItem = useGameStore((state) => state.buyItem);
  const sellItem = useGameStore((state) => state.sellItem);
  const { t } = useTranslation();

  const [confirmMode, setConfirmMode] = useState<"buy" | "sell" | null>(null);

  const itemName = t(`shop:items.${item.id}.name`, {
    defaultValue: item.name,
  });
  const itemDescription = t(`shop:items.${item.id}.description`, {
    defaultValue: item.description,
  });

  const isPassive = item.itemType === "passive";
  const isOwned = isPassive && player.ownedPassiveItemsIds.includes(item.id);
  const activeLifestyleInSlot =
    isPassive && item.lifestyleSlot
      ? getActiveLifestyleItem(player, item.lifestyleSlot)
      : null;
  const isActiveLifestyle = Boolean(
    isPassive && item.lifestyleSlot && activeLifestyleInSlot?.id === item.id,
  );
  const isSupersededLifestyle = Boolean(
    isPassive &&
      item.lifestyleSlot &&
      activeLifestyleInSlot &&
      activeLifestyleInSlot.tier > item.tier,
  );
  const isLifestyleUpgrade = Boolean(
    isPassive &&
      item.lifestyleSlot &&
      activeLifestyleInSlot &&
      activeLifestyleInSlot.tier < item.tier,
  );

  const consumableQty =
    item.itemType === "consumable"
      ? (player.ownedConsumableItems[item.id] ?? 0)
      : 0;
  const canAfford = player.money >= item.cost;
  const resaleValue = isPassive ? getItemResaleValue(item) : 0;
  const weeklyUpkeep =
    isPassive && item.weeklyUpkeep && item.weeklyUpkeep > 0
      ? item.weeklyUpkeep
      : 0;

  const itemEffects =
    item.itemType === "passive" ? item.statImpact : item.consumeEffect;

  const effectEntries = Object.entries(itemEffects).filter(
    (entry): entry is [string, number] => entry[1] !== undefined,
  );

  const previousLifestyleName = activeLifestyleInSlot
    ? t(`shop:items.${activeLifestyleInSlot.id}.name`, {
        defaultValue: activeLifestyleInSlot.name,
      })
    : "";

  const handleConfirmBuy = () => {
    setConfirmMode(null);
    const result = buyItem(item);
    if (result.success) {
      if (result.replacedLifestyleItem) {
        toast.success(
          t("shop:shop.lifestyleUpgraded", {
            name: itemName,
          }),
        );
      } else {
        toast.success(
          t("shop:shop.itemPurchasedNamed", {
            name: itemName,
          }),
        );
      }
    } else {
      toast.error(
        result.error ? t(`errors:${result.error}`) : t("errors:unknown"),
      );
    }
  };

  const handleConfirmSell = () => {
    setConfirmMode(null);
    const result = sellItem(item);
    if (result.success) {
      if (result.isLifestyleDowngrade) {
        toast.warning(
          t("shop:shop.lifestyleDowngraded", {
            name: itemName,
            refund: result.refund,
            focusPenalty: result.focusPenaltyApplied,
          }),
        );
      } else {
        toast.success(
          t("shop:shop.itemSold", {
            name: itemName,
            refund: result.refund,
          }),
        );
      }
    } else {
      toast.error(
        result.error ? t(`errors:${result.error}`) : t("errors:unknown"),
      );
    }
  };

  const handleCancelModal = () => {
    setConfirmMode(null);
  };

  const cardToneClasses = isActiveLifestyle
    ? "border-accent bg-surface ring-1 ring-accent/40"
    : isOwned
      ? "border-success/70 bg-surface"
      : isSupersededLifestyle
        ? "border-border bg-surface/60 opacity-70"
        : canAfford
          ? "border-border bg-surface"
          : "border-border/70 bg-surface/75";

  const buyConfirmMessage =
    isLifestyleUpgrade && activeLifestyleInSlot
      ? t("shop:shop.upgradeLifestyleConfirm", {
          name: itemName,
          previousName: previousLifestyleName,
          cost: item.cost,
          upkeep: weeklyUpkeep,
        })
      : weeklyUpkeep > 0
        ? t("shop:shop.buyUpkeepItemConfirm", {
            name: itemName,
            cost: item.cost,
            upkeep: weeklyUpkeep,
          })
        : t("shop:shop.buyItemConfirm", {
            name: itemName,
            cost: item.cost,
          });

  const sellConfirmMessage = isActiveLifestyle
    ? t("shop:shop.downgradeLifestyleConfirm", {
        name: itemName,
        refund: resaleValue,
        upkeep: weeklyUpkeep,
        focusPenalty: LIFESTYLE_DOWNGRADE_FOCUS_PENALTY,
      })
    : weeklyUpkeep > 0
      ? t("shop:shop.sellUpkeepItemConfirm", {
          name: itemName,
          refund: resaleValue,
          upkeep: weeklyUpkeep,
        })
      : t("shop:shop.sellItemConfirm", {
          name: itemName,
          refund: resaleValue,
        });

  return (
    <article
      className={`flex h-full w-full flex-col justify-between gap-3 rounded-lg border p-3 text-pretty transition-colors ${cardToneClasses}`}
    >
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-1">
          {isActiveLifestyle ? (
            <span className="bg-accent/20 text-accent inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {t("shop:shop.activeBadge")}
            </span>
          ) : isOwned ? (
            <span className="bg-success/20 text-success inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              {t("shop:shop.ownedBadge")}
            </span>
          ) : isSupersededLifestyle ? (
            <span className="bg-border/60 text-text-muted inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold">
              {t("shop:shop.supersededBadge")}
            </span>
          ) : consumableQty > 0 ? (
            <span className="bg-warning/20 text-warning inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold">
              {t("shop:shop.inBagCount", { count: consumableQty })}
            </span>
          ) : (
            <span className="text-text-muted text-[11px] font-semibold uppercase">
              {t("shop:shop.tierLabel", { tier: item.tier })}
            </span>
          )}

          {weeklyUpkeep > 0 && (
            <span
              className="bg-warning/15 border-warning/40 text-warning inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
              title={t("shop:shop.weeklyUpkeepTooltip", {
                upkeep: weeklyUpkeep,
              })}
            >
              <Repeat className="h-3 w-3" aria-hidden="true" />
              -${weeklyUpkeep}/{t("common.weekShort")}
            </span>
          )}
        </div>

        <ShopItemVisual item={item} alt={itemName} />

        <div className="flex flex-col gap-1">
          <h4 className="text-sm leading-snug font-bold">{itemName}</h4>
          <p className="text-text-muted text-xs leading-relaxed">
            {itemDescription}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-2.5">
        <div className="bg-background/40 border-border/60 rounded-md border p-2">
          <span className="text-text-muted mb-1 block text-[11px] font-semibold uppercase">
            {item.itemType === "consumable"
              ? t("shop:shop.instantEffect")
              : t("shop:shop.bonuses")}
          </span>
          <ul className="flex flex-col gap-0.5">
            {effectEntries.map(([statKey, statValue]) => (
              <StatImpactItem
                key={statKey}
                statKey={statKey}
                statValue={statValue}
              />
            ))}
          </ul>
        </div>

        {isOwned ? (
          <button
            type="button"
            onClick={() => setConfirmMode("sell")}
            className="border-warning/60 bg-warning/15 text-warning hover:bg-warning/25 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-bold transition-all active:scale-95"
          >
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isActiveLifestyle
                ? t("shop:shop.downgradeFor", { refund: resaleValue })
                : t("shop:shop.sellFor", { refund: resaleValue })}
            </span>
          </button>
        ) : isSupersededLifestyle ? (
          <button
            type="button"
            disabled
            className="border-border bg-background/50 text-text-muted w-full cursor-not-allowed rounded-md border px-3 py-2 text-xs font-semibold"
          >
            {t("shop:shop.higherTierActive")}
          </button>
        ) : (
          <button
            type="button"
            disabled={!canAfford}
            onClick={() => setConfirmMode("buy")}
            className={`flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition-all ${
              canAfford
                ? "bg-button text-button-text cursor-pointer hover:brightness-110 active:scale-95"
                : "border-border bg-background/50 text-text-muted cursor-not-allowed border opacity-75"
            }`}
          >
            {isLifestyleUpgrade && (
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {!canAfford
                ? t("shop:shop.unaffordablePrice", { cost: item.cost })
                : isLifestyleUpgrade
                  ? t("shop:shop.upgradeFor", { cost: item.cost })
                  : t("shop:shop.buyFor", { cost: item.cost })}
            </span>
          </button>
        )}
      </section>

      <ConfirmModal
        isOpen={confirmMode === "buy"}
        title={
          isLifestyleUpgrade
            ? t("shop:shop.upgradeLifestyleTitle")
            : t("shop:shop.buyItemTitle")
        }
        message={buyConfirmMessage}
        confirmLabel={
          isLifestyleUpgrade ? t("shop:shop.upgrade") : t("shop:shop.buy")
        }
        onConfirm={handleConfirmBuy}
        onCancel={handleCancelModal}
      />

      <ConfirmModal
        isOpen={confirmMode === "sell"}
        title={
          isActiveLifestyle
            ? t("shop:shop.downgradeLifestyleTitle")
            : t("shop:shop.sellItemTitle")
        }
        message={sellConfirmMessage}
        confirmLabel={
          isActiveLifestyle ? t("shop:shop.downgrade") : t("shop:shop.sell")
        }
        variant="warning"
        onConfirm={handleConfirmSell}
        onCancel={handleCancelModal}
      />
    </article>
  );
};

export default ShopItemCard;
