import { Briefcase, HeartPulse, Sparkles, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PerkBucket } from "../../gameEngine/interfaces/Perk";
import { getAcquiredPerkStacks } from "../../gameEngine/perks";
import {
  buildPerkTotalsSummary,
  type PerkTotalEntry,
} from "../../gameEngine/profileSummary";
import { useGameStore } from "../../store/useGameStore";

function getBucketIcon(bucket: PerkBucket, className = "h-4 w-4 shrink-0") {
  switch (bucket) {
    case "vitalsGrowth":
      return <HeartPulse className={className} aria-hidden="true" />;
    case "careerMarket":
      return <Briefcase className={className} aria-hidden="true" />;
    case "luckEfficiency":
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

function formatPerkTotal(
  entry: PerkTotalEntry,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (entry.key === "jobStressReduction") {
    if (entry.value < 0) {
      return t("perks:profile.totals.jobStressIncrease", {
        value: Math.abs(entry.value),
      });
    }
    return t("perks:profile.totals.jobStressReduction", { value: entry.value });
  }
  if (entry.key === "teamLeadTenureBonus") {
    return t("perks:profile.totals.teamLeadTenureBonus", {
      value: entry.value + 1,
    });
  }
  const sign = entry.value > 0 ? "+" : "";
  return t(`perks:profile.totals.${entry.key}`, {
    sign,
    value: entry.value,
  });
}

const ActivePerksSection = () => {
  const { t } = useTranslation(["common", "perks"]);
  const acquiredPerks = useGameStore((state) => state.player.acquiredPerks);
  const stackedPerks = getAcquiredPerkStacks({ acquiredPerks });
  const totals = buildPerkTotalsSummary({ acquiredPerks });
  const totalCount = acquiredPerks?.length ?? 0;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {t("perks:profile.currentBuildTitle")}
        </h2>
        <span className="text-text-muted text-xs font-semibold">
          {t("perks:profile.totalPerks", { count: totalCount })}
        </span>
      </div>

      {stackedPerks.length === 0 ? (
        <div className="ui-surface text-text-muted p-3.5 text-sm">
          {t("perks:profile.emptyBuild")}
        </div>
      ) : (
        <>
          {totals.length > 0 && (
            <div className="ui-surface flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 text-xs">
              <span className="text-text-muted font-semibold uppercase">
                {t("perks:profile.totalsLabel")}:
              </span>
              <p className="text-text font-medium">
                {totals.map((entry) => formatPerkTotal(entry, t)).join(" · ")}
              </p>
            </div>
          )}

          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {stackedPerks.map(({ perk, stacks }) => {
              const isRare = perk.rarity === "rare";
              return (
                <li
                  key={perk.id}
                  className={`ui-card flex items-start gap-2.5 p-2.5 ${
                    isRare ? "border-warning/60" : ""
                  }`}
                >
                  <div
                    className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                      isRare
                        ? "border-warning/50 bg-warning/15 text-warning"
                        : "border-xp/30 bg-xp/10 text-xp"
                    }`}
                  >
                    {getBucketIcon(perk.bucket)}
                    {stacks > 1 && (
                      <span className="bg-xp text-bg absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold">
                        ×{stacks}
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex items-center gap-1">
                      <span className="text-text truncate text-xs font-bold">
                        {t(perk.nameKey)}
                      </span>
                      {isRare && (
                        <Star
                          className="text-warning h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="text-text-muted line-clamp-2 text-[11px] leading-snug">
                      {t(perk.effectSummaryKey)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
};

export default ActivePerksSection;
