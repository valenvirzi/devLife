import { useTranslation } from "react-i18next";
import ShopItemCard from "./ShopItemCard";
import type { ShopItem } from "../../gameEngine/interfaces/Item";

interface ShopItemListSectionProps {
  title: string;
  itemsList: ShopItem[];
  subtitle?: string;
  badgeText?: string;
}

const ShopItemListSection = ({
  title,
  itemsList,
  subtitle,
  badgeText,
}: ShopItemListSectionProps) => {
  const { t } = useTranslation();

  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-base font-bold">{t(`shop:shop.${title}`)}</h3>
          {subtitle && (
            <p className="text-text-muted text-xs">{subtitle}</p>
          )}
        </div>
        {badgeText && (
          <span className="bg-surface border-border text-text-muted rounded-full border px-2.5 py-0.5 text-xs font-semibold">
            {badgeText}
          </span>
        )}
      </div>

      <ul
        className={`flex items-stretch gap-3 overflow-x-auto pb-2 pt-1 ${
          itemsList.length === 1 ? "justify-start" : "snap-x snap-mandatory"
        }`}
      >
        {itemsList.map((item) => (
          <li key={item.id} className="w-56 shrink-0 snap-start">
            <ShopItemCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ShopItemListSection;
