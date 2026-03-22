import { useTranslation } from "react-i18next";
import ShopItemCard from "./ShopItemCard";
import type { ShopItem } from "../../gameEngine/interfaces/Item";

const ShopItemListSection = ({
  title,
  itemsList,
}: {
  title: string;
  itemsList: ShopItem[];
}) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col">
      <h3 className="font-semibold">{t(`shop:shop.${title}`)}</h3>
      <ul className="flex gap-2 overflow-x-auto py-2">
        {itemsList.map((item) => (
          <li key={item.id}>
            <ShopItemCard item={item} />
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ShopItemListSection;
