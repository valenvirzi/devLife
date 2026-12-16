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
  Maximize2,
  Package,
  Palmtree,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ShopItem } from "../../gameEngine/interfaces/Item";
import Modal from "../modals/Modal";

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

const CATEGORY_SPOTLIGHT_COLOR: Record<ShopItem["category"], string> = {
  energy: "var(--color-energy-stat)",
  focus: "var(--color-focus-stat)",
  programming: "var(--color-xp)",
  soft: "var(--color-accent)",
  learning: "var(--color-primary)",
  lifestyle: "var(--color-success)",
  consumable: "var(--color-warning)",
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
  description?: string;
  size?: "card" | "compact";
  expandable?: boolean;
}

const ShopItemVisual = ({
  item,
  alt,
  description,
  size = "card",
  expandable = false,
}: ShopItemVisualProps) => {
  const { t } = useTranslation();
  const normalizedSrc = normalizeItemImgSrc(item.imgSrc);
  const [imgStatus, setImgStatus] = useState<"loading" | "loaded" | "error">(
    normalizedSrc ? "loading" : "error",
  );
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  useEffect(() => {
    setImgStatus(normalizedSrc ? "loading" : "error");
    setIsLightboxOpen(false);
  }, [normalizedSrc]);

  const FallbackIcon = getShopItemFallbackIcon(item);
  const colorClasses = CATEGORY_ICON_COLORS[item.category];
  const spotlightColor = CATEGORY_SPOTLIGHT_COLOR[item.category];
  const spotlightStyle = {
    backgroundImage: `radial-gradient(circle at 50% 45%, color-mix(in srgb, ${spotlightColor} 22%, transparent), transparent 74%)`,
  };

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

  const canExpand = expandable && imgStatus === "loaded";
  const stageContent = (
    <>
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
              ? `max-h-full max-w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.28)] transition-transform duration-200 ${
                  canExpand ? "group-hover:scale-105 group-focus-visible:scale-105" : ""
                }`
              : "pointer-events-none absolute h-1 w-1 opacity-0"
          }
        />
      )}
      {canExpand && (
        <span
          aria-hidden="true"
          className="bg-background/75 border-border/70 text-text-muted group-hover:text-text group-hover:border-accent/60 absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded-md border backdrop-blur-xs transition-colors"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      )}
    </>
  );

  return (
    <>
      {canExpand ? (
        <button
          type="button"
          onClick={() => setIsLightboxOpen(true)}
          aria-label={t("shop:shop.expandArtworkAria", { name: alt })}
          style={spotlightStyle}
          className="ui-surface group hover:border-accent/60 focus-visible:ring-accent relative flex h-36 w-full cursor-zoom-in items-center justify-center overflow-hidden p-2.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          {stageContent}
        </button>
      ) : (
        <div
          style={spotlightStyle}
          className="ui-surface relative flex h-36 w-full items-center justify-center overflow-hidden p-2.5"
        >
          {stageContent}
        </div>
      )}

      {isLightboxOpen && normalizedSrc && (
        <Modal
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          title={alt}
          description={description}
          size="md"
        >
          <div
            style={{
              backgroundImage: `radial-gradient(circle at 50% 45%, color-mix(in srgb, ${spotlightColor} 26%, transparent), transparent 72%)`,
            }}
            className="ui-surface flex items-center justify-center overflow-hidden p-6"
          >
            <img
              src={normalizedSrc}
              alt={alt}
              className="max-h-[55vh] w-full object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)]"
            />
          </div>
        </Modal>
      )}
    </>
  );
};

export default ShopItemVisual;
