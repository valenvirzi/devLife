import type { ShopItem } from "../../gameEngine/interfaces/Item";
import { useTranslation } from "react-i18next";
import StatImpactItem from "./StatImpactItem";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";

const ShopItemCard = ({ item }: { item: ShopItem }) => {
  // TODO: Apply filtering based on player owned items, show disabled state if player can't buy it, etc. Like it's done with courses.
  const {
    // player,
    buyItem,
  } = useGameStore();
  const { t } = useTranslation();
  const itemEffects =
    item.itemType === "passive" ? item.statImpact : item.consumeEffect;

  const effectEntries = Object.entries(itemEffects).filter(
    (entry): entry is [string, number] => entry[1] !== undefined,
  );

  const handleBuyItem = () => {
    const confirmed = confirm(t("Are you sure you want to buy this item?"));

    if (!confirmed) {
      toast.info(t("shop:purchaseCancelled"));
      return;
    }

    const result = buyItem(item);
    if (result.success) {
      toast.success(t("shop:itemPurchased"));
    } else {
      toast.error(
        result.error ? t(`errors:${result.error}`) : t("errors:unknown"),
      );
    }
  };
  // TODO: Fix styles and layout when there is just one item in the section, and when there are many items (overflow-x)
  return (
    <article className="border-accent flex h-full min-w-44 flex-col justify-between gap-2 rounded-sm border p-3 text-pretty">
      <section className="flex flex-col gap-2">
        <div className="border-text-muted flex items-center justify-center rounded-sm border p-1">
          <img className="w-28" src={item.imgSrc} alt={item.name} />
        </div>
        <div>
          <span className="text-lg font-semibold">{item.name}</span>
          <p className="text-xs">{item.description}</p>
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <div>
          <span className="text-text-muted text-sm font-semibold uppercase">
            {/* TODO: fix naming */}
            {t("Stats")}
          </span>
          <ul>
            {effectEntries.map(([statKey, statValue]) => (
              <StatImpactItem
                key={statKey}
                statKey={statKey}
                statValue={statValue}
              />
            ))}
          </ul>
        </div>
        <button
          className={`bg-button text-button-text rounded-sm p-2 font-semibold transition-all active:scale-95`}
          type="button"
          onClick={handleBuyItem}
        >
          ${item.cost}
        </button>
      </section>
    </article>
  );
};

export default ShopItemCard;
