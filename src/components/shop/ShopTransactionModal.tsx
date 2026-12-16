import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  ArrowDownRight,
  BookOpen,
  Brain,
  Code2,
  Coins,
  Package,
  Repeat,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ShopItem } from "../../gameEngine/interfaces/Item";
import {
  getPurchasePreview,
  getSellPreview,
  type ShopPreviewStatKey,
  type StatDeltaPreview,
} from "../../gameEngine/shopPreview";
import { useGameStore } from "../../store/useGameStore";
import Modal from "../modals/Modal";
import ShopItemVisual from "./ShopItemVisual";

export interface ShopTransactionModalProps {
  isOpen: boolean;
  mode: "buy" | "sell";
  item: ShopItem;
  onConfirm: () => void;
  onCancel: () => void;
}

const STAT_ICONS: Record<ShopPreviewStatKey, LucideIcon> = {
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

function formatSignedCurrency(amount: number): string {
  if (amount > 0) return `+$${amount}`;
  if (amount < 0) return `-$${Math.abs(amount)}`;
  return "$0";
}

function StatBeforeAfterBar({ entry }: { entry: StatDeltaPreview }) {
  const { t } = useTranslation();
  const Icon = STAT_ICONS[entry.statKey] ?? Zap;
  const isPositive = entry.delta > 0;
  const isNegative = entry.delta < 0;

  const scaleMax = Math.max(entry.max ?? 100, entry.before, entry.after, 1);
  const beforePct = Math.min(100, Math.max(0, (entry.before / scaleMax) * 100));
  const afterPct = Math.min(100, Math.max(0, (entry.after / scaleMax) * 100));
  const basePct = Math.min(beforePct, afterPct);
  const deltaPct = Math.abs(afterPct - beforePct);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-medium">
          <Icon className="text-text-muted h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t(`stats.${entry.statKey}`)}</span>
        </span>
        <span className="flex items-center gap-1 font-semibold tabular-nums">
          <span className="text-text-muted">{entry.before}</span>
          <ArrowRight className="text-text-muted h-3 w-3" aria-hidden="true" />
          <span>{entry.after}</span>
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
              isPositive
                ? "bg-success/15 text-success"
                : isNegative
                  ? "bg-error/15 text-error"
                  : "bg-border/60 text-text-muted"
            }`}
          >
            {isPositive ? (
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            ) : isNegative ? (
              <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
            ) : null}
            {isPositive ? `+${entry.delta}` : entry.delta}
          </span>
        </span>
      </div>
      <div
        className="bg-border/60 relative h-2 w-full overflow-hidden rounded-full"
        aria-hidden="true"
      >
        <div
          className="bg-primary/50 absolute inset-y-0 left-0 rounded-l-full"
          style={{ width: `${basePct}%` }}
        />
        {deltaPct > 0 && (
          <div
            className={`absolute inset-y-0 ${
              isPositive ? "bg-success" : "bg-error"
            }`}
            style={{ left: `${basePct}%`, width: `${deltaPct}%` }}
          />
        )}
      </div>
    </div>
  );
}

const ShopTransactionModal = ({
  isOpen,
  mode,
  item,
  onConfirm,
  onCancel,
}: ShopTransactionModalProps) => {
  const { t } = useTranslation();
  const state = useGameStore((store) => store);

  if (!isOpen) return null;

  const itemName = t(`shop:items.${item.id}.name`, {
    defaultValue: item.name,
  });

  if (mode === "buy") {
    const preview = getPurchasePreview(state, item);
    const isLifestyleUpgrade = preview.replacedLifestyleItem !== null;
    const replacedName = preview.replacedLifestyleItem
      ? t(`shop:items.${preview.replacedLifestyleItem.id}.name`, {
          defaultValue: preview.replacedLifestyleItem.name,
        })
      : "";
    const netDelta = preview.weeklyNetCashAfter - preview.weeklyNetCashBefore;
    const upkeepChanged =
      preview.weeklyUpkeepAfter !== preview.weeklyUpkeepBefore;

    return (
      <Modal
        isOpen={isOpen}
        onClose={onCancel}
        title={
          isLifestyleUpgrade
            ? t("shop:shop.upgradeLifestyleTitle")
            : t("shop:shop.buyItemTitle")
        }
        size="md"
      >
        <div className="flex flex-col gap-3">
          <div className="ui-surface flex items-center gap-3 p-2.5">
            <ShopItemVisual item={item} alt={itemName} size="compact" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{itemName}</p>
              <p className="text-text-muted text-xs">
                {t("shop:shop.tierLabel", { tier: item.tier })}
              </p>
            </div>
            <span className="text-error text-sm font-bold tabular-nums">
              -${preview.cost}
            </span>
          </div>

          {isLifestyleUpgrade && (
            <div className="bg-accent/10 border-accent/40 text-accent flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold">
              <ArrowRightLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {t("shop:shop.replacesItem", { name: replacedName })}
              </span>
            </div>
          )}

          {preview.statDeltas.length > 0 && (
            <div className="ui-surface flex flex-col gap-2.5 p-3">
              <span className="text-text-muted text-[11px] font-semibold uppercase">
                {t("shop:shop.previewStatsTitle")}
              </span>
              {preview.statDeltas.map((entry) => (
                <StatBeforeAfterBar key={entry.statKey} entry={entry} />
              ))}
            </div>
          )}

          {preview.itemType === "consumable" && (
            <div className="ui-surface flex flex-col gap-2.5 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-muted flex items-center gap-1.5 font-semibold uppercase">
                  <Package className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("shop:shop.inventoryStripTitle")}
                </span>
                <span className="flex items-center gap-1 font-bold tabular-nums">
                  <span className="text-text-muted">
                    ×{preview.bagQuantityBefore}
                  </span>
                  <ArrowRight className="text-text-muted h-3 w-3" aria-hidden="true" />
                  <span className="text-success">
                    ×{preview.bagQuantityAfter}
                  </span>
                </span>
              </div>
              {preview.consumeEffectDeltas.length > 0 && (
                <>
                  <span className="text-text-muted text-[11px] font-semibold uppercase">
                    {t("shop:shop.previewConsumableEffect")}
                  </span>
                  {preview.consumeEffectDeltas.map((entry) => (
                    <StatBeforeAfterBar key={entry.statKey} entry={entry} />
                  ))}
                </>
              )}
            </div>
          )}

          <div className="ui-surface flex flex-col gap-2 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-muted flex items-center gap-1.5 font-medium">
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                {t("shop:shop.previewCashLabel")}
              </span>
              <span className="flex items-center gap-1 font-semibold tabular-nums">
                <span className="text-text-muted">${preview.moneyBefore}</span>
                <ArrowRight className="text-text-muted h-3 w-3" aria-hidden="true" />
                <span>${preview.moneyAfter}</span>
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-text-muted flex items-center gap-1.5 font-medium">
                {netDelta < 0 ? (
                  <TrendingDown className="text-warning h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <TrendingUp className="text-success h-3.5 w-3.5" aria-hidden="true" />
                )}
                {t("shop:shop.previewWeeklyNetCash")}
              </span>
              <span className="flex items-center gap-1 font-semibold tabular-nums">
                <span className="text-text-muted">
                  {formatSignedCurrency(preview.weeklyNetCashBefore)}/
                  {t("common.weekShort")}
                </span>
                <ArrowRight className="text-text-muted h-3 w-3" aria-hidden="true" />
                <span
                  className={
                    netDelta < 0
                      ? "text-warning"
                      : netDelta > 0
                        ? "text-success"
                        : ""
                  }
                >
                  {formatSignedCurrency(preview.weeklyNetCashAfter)}/
                  {t("common.weekShort")}
                </span>
              </span>
            </div>

            {upkeepChanged && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted flex items-center gap-1.5 font-medium">
                  <Repeat className="text-warning h-3.5 w-3.5" aria-hidden="true" />
                  {t("shop:shop.previewWeeklyUpkeep")}
                </span>
                <span className="flex items-center gap-1 font-semibold tabular-nums">
                  <span className="text-text-muted">
                    ${preview.weeklyUpkeepBefore}/{t("common.weekShort")}
                  </span>
                  <ArrowRight className="text-text-muted h-3 w-3" aria-hidden="true" />
                  <span className="text-warning">
                    ${preview.weeklyUpkeepAfter}/{t("common.weekShort")}
                  </span>
                </span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="ui-button-secondary min-h-11 cursor-pointer px-4 py-2 text-sm font-semibold"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              disabled={!preview.canPurchase}
              onClick={onConfirm}
              className="ui-button-primary min-h-11 cursor-pointer px-4 py-2 text-sm font-semibold"
            >
              {isLifestyleUpgrade
                ? t("shop:shop.upgradeFor", { cost: preview.cost })
                : t("shop:shop.buyFor", { cost: preview.cost })}
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  const sellPreview = getSellPreview(state, item);
  const netDelta =
    sellPreview.weeklyNetCashAfter - sellPreview.weeklyNetCashBefore;
  const upkeepChanged =
    sellPreview.weeklyUpkeepAfter !== sellPreview.weeklyUpkeepBefore;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={
        sellPreview.isLifestyleDowngrade
          ? t("shop:shop.downgradeLifestyleTitle")
          : t("shop:shop.sellItemTitle")
      }
      size="md"
    >
      <div className="flex flex-col gap-3">
        <div className="ui-surface flex items-center gap-3 p-2.5">
          <ShopItemVisual item={item} alt={itemName} size="compact" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{itemName}</p>
            <p className="text-text-muted text-xs">
              {t("shop:shop.resaleRateHint")}
            </p>
          </div>
          <span className="text-success text-sm font-bold tabular-nums">
            +${sellPreview.refund}
          </span>
        </div>

        {sellPreview.isLifestyleDowngrade && (
          <div className="bg-warning/10 border-warning/40 text-warning flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-semibold">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              {t("shop:shop.downgradeFocusWarning", {
                focusPenalty: sellPreview.focusPenaltyApplied,
              })}
            </span>
          </div>
        )}

        {sellPreview.lostStats.length > 0 && (
          <div className="ui-surface flex flex-col gap-2.5 p-3">
            <span className="text-text-muted text-[11px] font-semibold uppercase">
              {t("shop:shop.previewLostStatsTitle")}
            </span>
            {sellPreview.lostStats.map((entry) => (
              <StatBeforeAfterBar key={entry.statKey} entry={entry} />
            ))}
          </div>
        )}

        <div className="ui-surface flex flex-col gap-2 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-muted flex items-center gap-1.5 font-medium">
              <Coins className="text-success h-3.5 w-3.5" aria-hidden="true" />
              {t("shop:shop.previewCashLabel")}
            </span>
            <span className="flex items-center gap-1 font-semibold tabular-nums">
              <span className="text-text-muted">${sellPreview.moneyBefore}</span>
              <ArrowRight className="text-text-muted h-3 w-3" aria-hidden="true" />
              <span className="text-success">${sellPreview.moneyAfter}</span>
            </span>
          </div>

          {upkeepChanged && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-muted flex items-center gap-1.5 font-medium">
                <TrendingUp
                  className="text-success h-3.5 w-3.5"
                  aria-hidden="true"
                />
                {t("shop:shop.previewWeeklyNetCash")}
              </span>
              <span className="flex items-center gap-1 font-semibold tabular-nums">
                <span className="text-text-muted">
                  {formatSignedCurrency(sellPreview.weeklyNetCashBefore)}/
                  {t("common.weekShort")}
                </span>
                <ArrowRight className="text-text-muted h-3 w-3" aria-hidden="true" />
                <span className={netDelta > 0 ? "text-success" : ""}>
                  {formatSignedCurrency(sellPreview.weeklyNetCashAfter)}/
                  {t("common.weekShort")}
                </span>
              </span>
            </div>
          )}
        </div>

        <p className="text-text-muted text-[11px]">
          {t("shop:shop.sellUndoHint")}
        </p>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="ui-button-secondary min-h-11 cursor-pointer px-4 py-2 text-sm font-semibold"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={!sellPreview.canSell}
            onClick={onConfirm}
            className="ui-button-warning min-h-11 cursor-pointer px-4 py-2 text-sm font-semibold"
          >
            {sellPreview.isLifestyleDowngrade
              ? t("shop:shop.downgradeFor", { refund: sellPreview.refund })
              : t("shop:shop.sellFor", { refund: sellPreview.refund })}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ShopTransactionModal;
