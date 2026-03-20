import { createFileRoute } from "@tanstack/react-router";
import { ArrowBigUpDash } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ENERGY_ITEMS, PROGRAMMING_ITEMS } from "../gameEngine/itemsGeneration";
import ShopItemCard from "../components/shop/ShopItemCard";

export const Route = createFileRoute("/shop")({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <main className="flex flex-col gap-3 px-5 py-4">
      <h2 className="text-xl font-bold">{t("shop:shop.itemShop")}</h2>
      <div className="flex flex-col">
        {/* TODO: Make Component out of this element to reuse on each shop section */}
        <h3 className="font-semibold">Energy</h3>
        <ul className="flex gap-2 overflow-x-auto py-2">
          {ENERGY_ITEMS.map((item) => (
            <li key={item.id}>
              <ShopItemCard item={item} />
            </li>
          ))}
          <li className="border-accent flex min-w-44 flex-col justify-between gap-2 rounded-sm border p-3 text-pretty">
            <div className="border-text-muted flex items-center justify-center rounded-sm border p-1">
              <img className="w-28" src="yogaBall.png" alt="Yoga Ball" />
            </div>
            <div>
              <span className="text-lg font-semibold">Yoga Ball</span>
              <p className="text-xs">
                The perfect place to rest your cheeks for long periods of time.
              </p>
            </div>
            <section>
              <span className="text-text-muted text-sm font-semibold uppercase">
                Stats
              </span>
              <ul>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Max Energy: +{10}</span>
                </li>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Energy Recovery: +{10}</span>
                </li>
              </ul>
            </section>
            <button
              className={`bg-button text-button-text rounded-sm p-2 font-semibold transition-all active:scale-95`}
              type="button"
            >
              ${40}
            </button>
          </li>
          <li className="border-accent flex min-w-44 flex-col justify-between gap-2 rounded-sm border p-3 text-pretty">
            <div className="border-text-muted flex items-center justify-center rounded-sm border p-1">
              <img className="w-28" src="yogaBall.png" alt="Yoga Ball" />
            </div>
            <div>
              <span className="text-lg font-semibold">Yoga Ball</span>
              <p className="text-xs">
                The perfect place to rest your cheeks for long periods of time.
              </p>
            </div>
            <section>
              <span className="text-text-muted text-sm font-semibold uppercase">
                Stats
              </span>
              <ul>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Max Energy: +{10}</span>
                </li>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Energy Recovery: +{10}</span>
                </li>
              </ul>
            </section>
            <button
              className={`bg-button text-button-text rounded-sm p-2 font-semibold transition-all active:scale-95`}
              type="button"
            >
              ${40}
            </button>
          </li>
          <li className="border-accent flex min-w-44 flex-col justify-between gap-2 rounded-sm border p-3 text-pretty">
            <div className="border-text-muted flex items-center justify-center rounded-sm border p-1">
              <img className="w-28" src="yogaBall.png" alt="Yoga Ball" />
            </div>
            <div>
              <span className="text-lg font-semibold">Yoga Ball</span>
              <p className="text-xs">
                The perfect place to rest your cheeks for long periods of time.
              </p>
            </div>
            <section>
              <span className="text-text-muted text-sm font-semibold uppercase">
                Stats
              </span>
              <ul>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Max Energy: +{10}</span>
                </li>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Energy Recovery: +{10}</span>
                </li>
              </ul>
            </section>
            <button
              className={`bg-button text-button-text rounded-sm p-2 font-semibold transition-all active:scale-95`}
              type="button"
            >
              ${40}
            </button>
          </li>
        </ul>
      </div>
      {/* TODO: Make Component out of this element to reuse on each shop section */}
      <div className="flex flex-col">
        <h3 className="font-semibold">Programming</h3>
        <ul className="flex gap-2 overflow-x-auto py-2">
          {PROGRAMMING_ITEMS.map((item) => (
            <li key={item.id}>
              <ShopItemCard item={item} />
            </li>
          ))}
          <li className="border-accent flex min-w-44 flex-col justify-between gap-2 rounded-sm border p-3 text-pretty">
            <div className="border-text-muted flex items-center justify-center rounded-sm border p-1">
              <img className="w-28" src="yogaBall.png" alt="Yoga Ball" />
            </div>
            <div>
              <span className="text-lg font-semibold">Yoga Ball</span>
              <p className="text-xs">
                The perfect place to rest your cheeks for long periods of time.
              </p>
            </div>
            <section>
              <span className="text-text-muted text-sm font-semibold uppercase">
                Stats
              </span>
              <ul>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Max Energy: +{10}</span>
                </li>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Energy Recovery: +{10}</span>
                </li>
              </ul>
            </section>
            <button
              className={`bg-button text-button-text rounded-sm p-2 font-semibold transition-all active:scale-95`}
              type="button"
            >
              ${40}
            </button>
          </li>
          <li className="border-accent flex min-w-44 flex-col justify-between gap-2 rounded-sm border p-3 text-pretty">
            <div className="border-text-muted flex items-center justify-center rounded-sm border p-1">
              <img className="w-28" src="yogaBall.png" alt="Yoga Ball" />
            </div>
            <div>
              <span className="text-lg font-semibold">Yoga Ball</span>
              <p className="text-xs">
                The perfect place to rest your cheeks for long periods of time.
              </p>
            </div>
            <section>
              <span className="text-text-muted text-sm font-semibold uppercase">
                Stats
              </span>
              <ul>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Max Energy: +{10}</span>
                </li>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Energy Recovery: +{10}</span>
                </li>
              </ul>
            </section>
            <button
              className={`bg-button text-button-text rounded-sm p-2 font-semibold transition-all active:scale-95`}
              type="button"
            >
              ${40}
            </button>
          </li>
          <li className="border-accent flex min-w-44 flex-col justify-between gap-2 rounded-sm border p-3 text-pretty">
            <div className="border-text-muted flex items-center justify-center rounded-sm border p-1">
              <img className="w-28" src="yogaBall.png" alt="Yoga Ball" />
            </div>
            <div>
              <span className="text-lg font-semibold">Yoga Ball</span>
              <p className="text-xs">
                The perfect place to rest your cheeks for long periods of time.
              </p>
            </div>
            <section>
              <span className="text-text-muted text-sm font-semibold uppercase">
                Stats
              </span>
              <ul>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Max Energy: +{10}</span>
                </li>
                <li className="flex items-center gap-1">
                  <ArrowBigUpDash className="text-xp h-5 w-5" />
                  <span className="text-xs">Energy Recovery: +{10}</span>
                </li>
              </ul>
            </section>
            <button
              className={`bg-button text-button-text rounded-sm p-2 font-semibold transition-all active:scale-95`}
              type="button"
            >
              ${40}
            </button>
          </li>
        </ul>
      </div>
    </main>
  );
}
