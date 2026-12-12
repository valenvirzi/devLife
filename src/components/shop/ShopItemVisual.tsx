import { useEffect, useState } from "react";
import {
  BookOpen,
  Brain,
  Building,
  Building2,
  Bus,
  Car,
  Code2,
  Coffee,
  Footprints,
  Home,
  Package,
  Palmtree,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ShopItem } from "../../gameEngine/interfaces/Item";

const ITEM_FALLBACK_ICONS: Record<string, LucideIcon> = {
  "lifestyle-housing-1-shared-room": Home,
  "lifestyle-housing-2-studio-apartment": Building,
  "lifestyle-housing-3-modern-condo": Building2,
  "lifestyle-commute-1-bus-pass": Bus,
  "lifestyle-commute-2-used-car": Car,
  "lifestyle-commute-3-ev": Car,
  "consumable-1-espresso-shot": Coffee,
  "consumable-2-mindful-walk": Footprints,
  "consumable-3-energy-drink": Zap,
  "consumable-4-weekend-getaway": Palmtree,
};

const CATEGORY_FALLBACK_ICONS: Record<ShopItem["category"], LucideIcon> = {
  energy: Zap,
  focus: Brain,
  programming: Code2,
  soft: Users,
  learning: BookOpen,
  lifestyle: Home,
  consumable: Coffee,
};

const CATEGORY_ICON_COLORS: Record<ShopItem["category"], string> = {
  energy: "text-energy-stat bg-energy-stat/15",
  focus: "text-focus-stat bg-focus-stat/15",
  programming: "text-xp bg-xp/15",
  soft: "text-accent bg-accent/15",
  learning: "text-primary bg-primary/15",
  lifestyle: "text-success bg-success/15",
  consumable: "text-warning bg-warning/15",
};

function normalizeItemImgSrc(imgSrc: string): string {
  const trimmed = imgSrc.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  return `/${trimmed}`;
}

function getShopItemFallbackIcon(item: ShopItem): LucideIcon {
  return (
    ITEM_FALLBACK_ICONS[item.id] ??
    CATEGORY_FALLBACK_ICONS[item.category] ??
    Package
  );
}

interface ShopItemVisualProps {
  item: ShopItem;
  alt: string;
  size?: "card" | "compact";
}

const ShopItemVisual = ({
  item,
  alt,
  size = "card",
}: ShopItemVisualProps) => {
  const normalizedSrc = normalizeItemImgSrc(item.imgSrc);
  const [imgStatus, setImgStatus] = useState<"loading" | "loaded" | "error">(
    normalizedSrc ? "loading" : "error",
  );

  useEffect(() => {
    setImgStatus(normalizedSrc ? "loading" : "error");
  }, [normalizedSrc]);

  const FallbackIcon = getShopItemFallbackIcon(item);
  const colorClasses = CATEGORY_ICON_COLORS[item.category];

  if (size === "compact") {
    return (
      <div
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md ${
          imgStatus === "loaded" ? "bg-background/60" : colorClasses
        }`}
      >
        {imgStatus !== "loaded" && (
          <FallbackIcon className="h-5 w-5" aria-hidden="true" />
        )}
        {normalizedSrc && imgStatus !== "error" && (
          <img
            src={normalizedSrc}
            alt={alt}
            onLoad={() => setImgStatus("loaded")}
            onError={() => setImgStatus("error")}
            className={
              imgStatus === "loaded"
                ? "h-full w-full object-contain p-0.5"
                : "pointer-events-none absolute h-1 w-1 opacity-0"
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className="bg-background/60 border-border relative flex h-28 w-full items-center justify-center overflow-hidden rounded-md border p-2">
      {imgStatus !== "loaded" && (
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-xl ${colorClasses}`}
        >
          <FallbackIcon className="h-9 w-9" aria-hidden="true" />
        </div>
      )}
      {normalizedSrc && imgStatus !== "error" && (
        <img
          src={normalizedSrc}
          alt={alt}
          onLoad={() => setImgStatus("loaded")}
          onError={() => setImgStatus("error")}
          className={
            imgStatus === "loaded"
              ? "max-h-full max-w-full object-contain"
              : "pointer-events-none absolute h-1 w-1 opacity-0"
          }
        />
      )}
    </div>
  );
};

export default ShopItemVisual;
