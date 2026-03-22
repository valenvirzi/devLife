import type { ShopItem } from "../../gameEngine/interfaces/Item";
import { useTranslation } from "react-i18next";
import StatImpactItem from "./StatImpactItem";

const ShopItemCard = ({ item }: { item: ShopItem }) => {
  const { t } = useTranslation();
  const itemEffects =
    item.itemType === "passive" ? item.statImpact : item.consumeEffect;

  const effectEntries = Object.entries(itemEffects).filter(
    (entry): entry is [string, number] => entry[1] !== undefined,
  );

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
        >
          ${40}
        </button>
      </section>
    </article>
  );
};

export default ShopItemCard;
