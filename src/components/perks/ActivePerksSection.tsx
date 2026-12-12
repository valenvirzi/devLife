import { Briefcase, HeartPulse, Sparkles, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PerkBucket } from "../../gameEngine/interfaces/Perk";
import { getAcquiredPerkStacks } from "../../gameEngine/perks";
import { useGameStore } from "../../store/useGameStore";

function getBucketIcon(bucket: PerkBucket) {
  switch (bucket) {
    case "vitalsGrowth":
      return <HeartPulse className="h-3.5 w-3.5 shrink-0" />;
    case "careerMarket":
      return <Briefcase className="h-3.5 w-3.5 shrink-0" />;
    case "luckEfficiency":
      return <Sparkles className="h-3.5 w-3.5 shrink-0" />;
  }
}

const ActivePerksSection = () => {
  const { t } = useTranslation(["common", "perks"]);
  const acquiredPerks = useGameStore((state) => state.player.acquiredPerks);
  const stackedPerks = getAcquiredPerkStacks({ acquiredPerks });
  const totalCount = acquiredPerks?.length ?? 0;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {t("perks:profile.currentBuildTitle")}
        </h2>
        <span className="text-text-muted text-xs font-semibold">
          {t("perks:profile.totalPerks", { count: totalCount })}
        </span>
      </div>

      {stackedPerks.length === 0 ? (
        <div className="bg-surface/60 border-border text-text-muted rounded-lg border p-3.5 text-sm">
          {t("perks:profile.emptyBuild")}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {stackedPerks.map(({ perk, stacks }) => {
            const isRare = perk.rarity === "rare";
            return (
              <li
                key={perk.id}
                className={`bg-surface flex flex-col gap-1.5 rounded-lg border p-3 ${
                  isRare ? "border-warning/60" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-text text-sm font-bold">
                        {t(perk.nameKey)}
                      </span>
                      {stacks > 1 && (
                        <span className="bg-xp/20 text-xp rounded px-1.5 py-0.5 font-mono text-[11px] font-bold">
                          ×{stacks}
                        </span>
                      )}
                    </div>
                    <span className="text-text-muted inline-flex items-center gap-1 text-[11px]">
                      {getBucketIcon(perk.bucket)}
                      {t(`perks:buckets.${perk.bucket}`)}
                    </span>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                      isRare
                        ? "bg-warning/15 text-warning border-warning/50"
                        : "bg-xp/10 text-xp border-xp/30"
                    }`}
                  >
                    {isRare && <Star className="h-2.5 w-2.5 shrink-0" />}
                    {t(`perks:rarity.${perk.rarity}`)}
                  </span>
                </div>

                <p className="text-xp text-xs font-semibold">
                  {t(perk.effectSummaryKey)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ActivePerksSection;
