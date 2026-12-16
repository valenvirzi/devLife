import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Code2,
  Coins,
  Repeat,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ShopItem } from "../../gameEngine/interfaces/Item";
import {
  getActiveLifestyleItem,
  getItemResaleValue,
} from "../../gameEngine/shopEngine";
import { useGameStore } from "../../store/useGameStore";
import { Pressable } from "../motion/Pressable";
import ShopItemVisual from "./ShopItemVisual";
import ShopTransactionModal from "./ShopTransactionModal";

const CATEGORY_MAX_TIER: Record<ShopItem["category"], number> = {
  lifestyle: 3,
  consumable: 4,
  energy: 6,
  focus: 6,
  programming: 6,
  soft: 6,
  learning: 6,
};

const STAT_CHIP_ICONS: Record<string, LucideIcon> = {
  energyMax: Zap,
  energyRecovery: Zap,
  currentEnergy: Zap,
  focusMax: Brain,
  focusRecovery: Brain,
  currentFocus: Brain,
  programmingSkills: Code2,
  softSkills: Users,
  learningSkills: BookOpen,
};

function TierPips({
  tier,
  maxTier,
  label,
}: {
  tier: number;
  maxTier: number;
  label: string;
}) {
  const count = Math.max(maxTier, tier);
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={label}
      title={label}
    >
      {Array.from({ length: count }, (_, idx) => {
        const filled = idx < tier;
        return (
          <span
            key={idx}
            className={`h-1.5 w-1.5 rounded-full ${
              filled ? "bg-accent" : "bg-border"
            }`}
          />
        );
      })}
    </span>
  );
}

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

  const maxTier = CATEGORY_MAX_TIER[item.category] ?? 6;
  const tierAriaLabel = t("shop:shop.tierOfMax", {
    tier: item.tier,
    max: maxTier,
  });

  const handleConfirmBuy = () => {
    setConfirmMode(null);
    buyItem(item);
  };

  const handleConfirmSell = () => {
    setConfirmMode(null);
    sellItem(item);
  };

  const handleCancelModal = () => {
    setConfirmMode(null);
  };

  const cardSurfaceClass = isSupersededLifestyle
    ? "ui-surface border-border/70"
    : "ui-card";

  const cardToneClasses = isActiveLifestyle
    ? "border-accent ring-1 ring-accent/40"
    : isOwned
      ? "border-success/70"
      : "";

  return (
    <article
      className={`${cardSurfaceClass} flex h-full w-full flex-col justify-between gap-3 p-3 text-pretty ${cardToneClasses}`}
    >
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            {isActiveLifestyle ? (
              <span className="bg-accent/15 text-accent inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {t("shop:shop.activeBadge")}
              </span>
            ) : isOwned ? (
              <span className="bg-success/15 text-success inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                {t("shop:shop.ownedBadge")}
              </span>
            ) : isSupersededLifestyle ? (
              <span className="bg-border/60 text-text-muted inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold">
                {t("shop:shop.supersededBadge")}
              </span>
            ) : consumableQty > 0 ? (
              <span className="bg-warning/15 text-warning inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold">
                {t("shop:shop.inBagCount", { count: consumableQty })}
              </span>
            ) : null}
            <TierPips tier={item.tier} maxTier={maxTier} label={tierAriaLabel} />
          </div>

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

        <ShopItemVisual
          item={item}
          alt={itemName}
          description={itemDescription}
          expandable
        />

        <div className="flex flex-col gap-1">
          <h4 className="text-sm leading-snug font-bold">{itemName}</h4>
          <p className="text-text-muted text-xs leading-relaxed">
            {itemDescription}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {effectEntries.map(([statKey, statValue]) => {
            const isNegative = statValue < 0;
            const StatIcon = STAT_CHIP_ICONS[statKey] ?? Zap;
            const DirectionIcon = isNegative ? ArrowDownRight : ArrowUpRight;
            return (
              <span
                key={statKey}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  isNegative
                    ? "bg-error/10 border-error/30 text-error"
                    : "bg-surface border-border text-text"
                }`}
              >
                <StatIcon
                  className={`h-3 w-3 shrink-0 ${
                    isNegative ? "text-error" : "text-accent"
                  }`}
                  aria-hidden="true"
                />
                <DirectionIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>
                  {isNegative ? statValue : `+${statValue}`}{" "}
                  {t(`stats.${statKey}`)}
                </span>
              </span>
            );
          })}
        </div>

        {isOwned ? (
          <button
            type="button"
            onClick={() => setConfirmMode("sell")}
            className="ui-button-secondary flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold"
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
            className="ui-button-secondary min-h-11 w-full px-3 py-2 text-xs font-semibold"
          >
            {t("shop:shop.higherTierActive")}
          </button>
        ) : (
          <Pressable
            type="button"
            disabled={!canAfford}
            onClick={() => setConfirmMode("buy")}
            className={`ui-button-primary flex min-h-11 w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold ${
              canAfford ? "cursor-pointer" : ""
            }`}
          >
            {isLifestyleUpgrade && (
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {!canAfford
                ? t(
                    isLifestyleUpgrade
                      ? "shop:shop.upgradeShort"
                      : "shop:shop.buyShort",
                    {
                      short: item.cost - player.money,
                    },
                  )
                : isLifestyleUpgrade
                  ? t("shop:shop.upgradeFor", { cost: item.cost })
                  : t("shop:shop.buyFor", { cost: item.cost })}
            </span>
          </Pressable>
        )}
      </section>

      {confirmMode && (
        <ShopTransactionModal
          isOpen
          mode={confirmMode}
          item={item}
          onConfirm={
            confirmMode === "buy" ? handleConfirmBuy : handleConfirmSell
          }
          onCancel={handleCancelModal}
        />
      )}
    </article>
  );
};

export default ShopItemCard;
