import { Briefcase, HeartPulse, Sparkles, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  PerkBucket,
  PerkDefinition,
} from "../../gameEngine/interfaces/Perk";
import { getPerkById, getPerkStackCount } from "../../gameEngine/perks";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import { Modal } from "../modals";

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

const PerkDraftModal = () => {
  const { t } = useTranslation(["common", "perks", "errors"]);
  const isPerkDraftModalOpen = useGameStore(
    (state) => state.isPerkDraftModalOpen,
  );
  const pendingPerkDraft = useGameStore((state) => state.pendingPerkDraft);
  const player = useGameStore((state) => state.player);
  const runStatus = useGameStore((state) => state.runStatus);
  const hasActiveScorecard = useGameStore(
    (state) => state.activeScorecard !== null,
  );
  const closePerkDraftModal = useGameStore(
    (state) => state.closePerkDraftModal,
  );
  const selectPerk = useGameStore((state) => state.selectPerk);

  const draftPerks: PerkDefinition[] = (pendingPerkDraft ?? [])
    .map((id) => getPerkById(id))
    .filter((perk): perk is PerkDefinition => perk !== undefined);

  if (
    !isPerkDraftModalOpen ||
    hasActiveScorecard ||
    runStatus !== "active" ||
    player.pendingUpgrades <= 0 ||
    draftPerks.length === 0
  ) {
    return null;
  }

  const handleSelectPerk = (perk: PerkDefinition) => {
    const result = selectPerk(perk.id);
    if (!result.success) {
      toast.error(t(`errors:${result.error}`, { defaultValue: t("errors:unknown") }));
      return;
    }

    toast.success(
      t("perks:notifications.perkAcquired", {
        name: t(perk.nameKey),
        effect: t(perk.effectSummaryKey),
      }),
    );
  };

  return (
    <Modal
      isOpen={true}
      onClose={closePerkDraftModal}
      size="lg"
      title={t("perks:modal.title")}
      description={t("perks:modal.subtitle")}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <span className="bg-xp/15 text-xp border-xp/40 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            {t("perks:modal.pendingCount", { count: player.pendingUpgrades })}
          </span>
          <span className="text-text-muted">
            {t("perks:modal.chooseOneHint")}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {draftPerks.map((perk) => {
            const isRare = perk.rarity === "rare";
            const currentStacks = getPerkStackCount(player, perk.id);

            return (
              <button
                key={perk.id}
                type="button"
                onClick={() => handleSelectPerk(perk)}
                aria-label={`${t(perk.nameKey)} — ${t(perk.effectSummaryKey)}`}
                className={`bg-background/70 group flex cursor-pointer flex-col justify-between gap-3 rounded-lg border p-3.5 text-left transition-all hover:-translate-y-0.5 active:scale-[0.98] ${
                  isRare
                    ? "border-warning/70 hover:border-warning ring-warning/20 ring-1"
                    : "border-border hover:border-xp"
                }`}
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold tracking-wide uppercase">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${
                        isRare
                          ? "bg-warning/15 text-warning border-warning/50"
                          : "bg-xp/15 text-xp border-xp/40"
                      }`}
                    >
                      {isRare && <Star className="h-3 w-3 shrink-0" />}
                      {t(`perks:rarity.${perk.rarity}`)}
                    </span>

                    {perk.maxStacks > 1 && (
                      <span className="text-text-muted font-mono text-[10px]">
                        {currentStacks}/{perk.maxStacks}
                      </span>
                    )}
                  </div>

                  <span className="text-text-muted inline-flex items-center gap-1 text-[11px] font-semibold">
                    {getBucketIcon(perk.bucket)}
                    {t(`perks:buckets.${perk.bucket}`)}
                  </span>

                  <h3
                    className={`text-base leading-tight font-bold transition-colors ${
                      isRare
                        ? "text-text group-hover:text-warning"
                        : "text-text group-hover:text-xp"
                    }`}
                  >
                    {t(perk.nameKey)}
                  </h3>

                  <p className="text-text-muted text-xs leading-relaxed text-pretty">
                    {t(perk.descriptionKey)}
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <div
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-bold ${
                      isRare
                        ? "bg-warning/10 border-warning/40 text-warning"
                        : "bg-xp/10 border-xp/30 text-xp"
                    }`}
                  >
                    {t(perk.effectSummaryKey)}
                  </div>
                  <span className="text-text-muted group-hover:text-text text-center text-[11px] font-semibold transition-colors">
                    {t("perks:modal.selectButton")}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};

export default PerkDraftModal;
