import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  BookOpen,
  Brain,
  Code2,
  Coffee,
  Home,
  LayoutGrid,
  Package,
  Repeat,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import ConsumablesInventoryStrip from "../components/shop/ConsumablesInventoryStrip";
import ShopItemCard from "../components/shop/ShopItemCard";
import type { ShopItem } from "../gameEngine/interfaces/Item";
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
import { getShopSummary } from "../gameEngine/shopPreview";
import { useGameStore } from "../store/useGameStore";

export const Route = createFileRoute("/shop")({
  component: RouteComponent,
});

type ShopTabId =
  | "all"
  | "consumables"
  | "lifestyle"
  | "energy"
  | "focus"
  | "programming"
  | "softSkills"
  | "learning";

type ShopFilterMode = "all" | "affordable" | "owned";

interface ShopTabConfig {
  id: ShopTabId;
  labelKey: string;
  icon: LucideIcon;
}

const SHOP_TABS: readonly ShopTabConfig[] = [
  { id: "all", labelKey: "shop:shop.tabAll", icon: LayoutGrid },
  { id: "consumables", labelKey: "shop:shop.consumables", icon: Coffee },
  { id: "lifestyle", labelKey: "shop:shop.lifestyle", icon: Home },
  { id: "energy", labelKey: "shop:shop.energy", icon: Zap },
  { id: "focus", labelKey: "shop:shop.focus", icon: Brain },
  { id: "programming", labelKey: "shop:shop.programming", icon: Code2 },
  { id: "softSkills", labelKey: "shop:shop.softSkills", icon: Users },
  { id: "learning", labelKey: "shop:shop.learning", icon: BookOpen },
];

function formatSignedCurrency(amount: number): string {
  if (amount > 0) return `+$${amount}`;
  if (amount < 0) return `-$${Math.abs(amount)}`;
  return "$0";
}

function ShopSectionGrid({
  title,
  subtitle,
  badgeText,
  items,
}: {
  title: string;
  subtitle?: string;
  badgeText?: string;
  items: readonly ShopItem[];
}) {
  if (items.length === 0) return null;

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-base font-bold">{title}</h3>
          {subtitle && (
            <p className="text-text-muted text-xs">{subtitle}</p>
          )}
        </div>
        {badgeText && (
          <span className="ui-pill bg-surface border-border text-text-muted px-2.5 py-0.5 text-xs font-semibold">
            {badgeText}
          </span>
        )}
      </div>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.id} className="flex">
            <ShopItemCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function RouteComponent() {
  const { t } = useTranslation();
  const state = useGameStore((store) => store);
  const { player } = state;

  const [activeTab, setActiveTab] = useState<ShopTabId>("all");
  const [filterMode, setFilterMode] = useState<ShopFilterMode>("all");

  const summary = getShopSummary(state);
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

  const filterItems = useMemo(() => {
    const ownedSet = new Set(player.ownedPassiveItemsIds);
    return (items: readonly ShopItem[]): ShopItem[] => {
      if (filterMode === "all") return [...items];
      if (filterMode === "owned") {
        return items.filter((item) =>
          item.itemType === "passive"
            ? ownedSet.has(item.id)
            : (player.ownedConsumableItems[item.id] ?? 0) > 0,
        );
      }
      return items.filter((item) => {
        if (item.cost > player.money) return false;
        if (item.itemType === "passive") {
          if (ownedSet.has(item.id)) return false;
          if (item.lifestyleSlot) {
            const activeInSlot =
              item.lifestyleSlot === "housing" ? activeHousing : activeCommute;
            if (activeInSlot && activeInSlot.tier > item.tier) return false;
          }
        }
        return true;
      });
    };
  }, [
    activeCommute,
    activeHousing,
    filterMode,
    player.money,
    player.ownedConsumableItems,
    player.ownedPassiveItemsIds,
  ]);

  const sections = useMemo(() => {
    const list: {
      key: string;
      title: string;
      subtitle?: string;
      badgeText?: string;
      items: ShopItem[];
    }[] = [];

    if (activeTab === "all" || activeTab === "consumables") {
      list.push({
        key: "consumables",
        title: t("shop:shop.consumables"),
        subtitle: t("shop:shop.consumablesSubtitle"),
        items: filterItems(CONSUMABLE_ITEMS),
      });
    }

    if (activeTab === "all" || activeTab === "lifestyle") {
      list.push({
        key: "housing",
        title: t("shop:shop.housing"),
        subtitle:
          activeTab === "lifestyle" ? t("shop:shop.lifestyleSubtitle") : undefined,
        badgeText: activeHousingBadge,
        items: filterItems(HOUSING_ITEMS),
      });
      list.push({
        key: "commute",
        title: t("shop:shop.commute"),
        badgeText: activeCommuteBadge,
        items: filterItems(COMMUTE_ITEMS),
      });
    }

    if (activeTab === "all" || activeTab === "energy") {
      list.push({
        key: "energy",
        title: t("shop:shop.energy"),
        items: filterItems(ENERGY_ITEMS),
      });
    }

    if (activeTab === "all" || activeTab === "focus") {
      list.push({
        key: "focus",
        title: t("shop:shop.focus"),
        items: filterItems(FOCUS_ITEMS),
      });
    }

    if (activeTab === "all" || activeTab === "programming") {
      list.push({
        key: "programming",
        title: t("shop:shop.programming"),
        items: filterItems(PROGRAMMING_ITEMS),
      });
    }

    if (activeTab === "all" || activeTab === "softSkills") {
      list.push({
        key: "softSkills",
        title: t("shop:shop.softSkills"),
        items: filterItems(SOFT_ITEMS),
      });
    }

    if (activeTab === "all" || activeTab === "learning") {
      list.push({
        key: "learning",
        title: t("shop:shop.learning"),
        items: filterItems(LEARNING_ITEMS),
      });
    }

    return list.filter((section) => section.items.length > 0);
  }, [activeCommuteBadge, activeHousingBadge, activeTab, filterItems, t]);

  const totalOwnedCount =
    summary.ownedPassiveCount + summary.ownedConsumableCount;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{t("shop:shop.itemShop")}</h1>
      </div>

      {/* Summary bar: total upkeep/week, items owned, weekly net cash */}
      <section
        aria-label={t("shop:shop.summaryBarAria")}
        className="ui-card grid grid-cols-3 gap-2 p-3 text-xs"
      >
        <div className="ui-surface flex flex-col gap-0.5 p-2">
          <span className="text-text-muted flex items-center gap-1 text-[11px] font-semibold uppercase">
            <Repeat className="text-warning h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t("shop:shop.summaryUpkeep")}</span>
          </span>
          <span className="text-sm font-bold tabular-nums">
            ${summary.totalWeeklyUpkeep}/{t("common.weekShort")}
          </span>
        </div>

        <div className="ui-surface flex flex-col gap-0.5 p-2">
          <span className="text-text-muted flex items-center gap-1 text-[11px] font-semibold uppercase">
            <Package className="text-accent h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t("shop:shop.summaryOwned")}</span>
          </span>
          <span className="text-sm font-bold tabular-nums">
            {summary.ownedPassiveCount}/{summary.totalPassiveCount}
          </span>
        </div>

        <div className="ui-surface flex flex-col gap-0.5 p-2">
          <span className="text-text-muted flex items-center gap-1 text-[11px] font-semibold uppercase">
            {summary.weeklyNetCash < 0 ? (
              <TrendingDown
                className="text-error h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <TrendingUp
                className="text-success h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
            )}
            <span className="truncate">{t("shop:shop.summaryNetCash")}</span>
          </span>
          <span
            className={`text-sm font-bold tabular-nums ${
              summary.weeklyNetCash < 0 ? "text-error" : "text-success"
            }`}
          >
            {formatSignedCurrency(summary.weeklyNetCash)}/{t("common.weekShort")}
          </span>
        </div>
      </section>

      {/* Category tabs + All / Affordable / Owned filter */}
      <div className="flex flex-col gap-2">
        <div
          role="tablist"
          aria-label={t("shop:shop.categoryTabsAria")}
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {SHOP_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isSelected
                    ? "bg-primary border-primary text-primary-foreground"
                    : "bg-surface border-border text-text-muted hover:text-text"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t(tab.labelKey)}</span>
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label={t("shop:shop.filterAria", {
            defaultValue: "Filter shop items",
          })}
          className="ui-segmented relative flex w-full p-1"
        >
          <div
            aria-hidden="true"
            className={`ui-segmented-thumb absolute top-1 bottom-1 w-[calc(33.333%-4px)] transition-all duration-200 ease-in-out ${
              filterMode === "all"
                ? "left-1"
                : filterMode === "affordable"
                  ? "left-[calc(33.333%+2px)]"
                  : "left-[calc(66.666%+1px)]"
            }`}
          />
          {(
            [
              {
                id: "all" as const,
                label: t("shop:shop.filterAll", { defaultValue: "All" }),
              },
              {
                id: "affordable" as const,
                label: t("shop:shop.filterAffordable", {
                  defaultValue: "Affordable",
                }),
              },
              {
                id: "owned" as const,
                label: t("shop:shop.ownedFilterLabel", {
                  count: totalOwnedCount,
                }),
              },
            ] as const
          ).map((option) => {
            const isSelected = filterMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setFilterMode(option.id)}
                className={`relative z-10 flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-md px-2 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                  isSelected
                    ? "text-button-text"
                    : "text-text-muted hover:text-text"
                }`}
              >
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {(activeTab === "all" || activeTab === "consumables") && (
        <ConsumablesInventoryStrip context="shop" />
      )}

      {sections.length > 0 ? (
        <div className="flex flex-col gap-6">
          {sections.map((section) => (
            <ShopSectionGrid
              key={section.key}
              title={section.title}
              subtitle={section.subtitle}
              badgeText={section.badgeText}
              items={section.items}
            />
          ))}
        </div>
      ) : (
        <div className="ui-card flex flex-col items-center justify-center gap-3 p-8 text-center">
          <Package className="text-text-muted h-8 w-8" aria-hidden="true" />
          <p className="text-text-muted text-sm">
            {filterMode === "affordable"
              ? t("shop:shop.affordableFilterEmpty", {
                  defaultValue:
                    "No items you can afford in this category right now.",
                })
              : t("shop:shop.ownedFilterEmpty")}
          </p>
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className="ui-button-secondary min-h-11 cursor-pointer px-4 py-2 text-xs font-semibold"
          >
            {t("shop:shop.showAllItems")}
          </button>
        </div>
      )}
    </main>
  );
}
