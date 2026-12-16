import { motion } from "motion/react";
import {
  Briefcase,
  HeartPulse,
  RefreshCw,
  Scale,
  Sparkles,
  Star,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  PerkBucket,
  PerkDefinition,
} from "../../gameEngine/interfaces/Perk";
import {
  PERK_DRAFT_REROLL_FOCUS_COST,
  getAcquiredPerkStacks,
  getPerkById,
  getPerkStackCount,
} from "../../gameEngine/perks";
import { FEEDBACK_ANCHORS } from "../../feedback/feedbackAnchors";
import { useCelebrationStore } from "../../feedback/celebrationStore";
import { useGameStore } from "../../store/useGameStore";
import { useActiveBlockingModal } from "../../week/useWeekGates";
import { Modal } from "../modals";
import { useReducedMotion } from "../motion/useReducedMotion";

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

/** GDD 05 · Perk Draft: each card deals in, then flips, 120 ms apart. */
const DEAL_STAGGER_S = 0.12;
const DEAL_S = 0.3;
const FLIP_S = 0.45;
/** Time the other cards take to fall away before the pick is committed. */
const FALL_S = 0.24;
const PICK_COMMIT_MS = 340;

const PerkDraftModal = () => {
  const { t } = useTranslation(["common", "perks", "errors"]);
  const isPerkDraftModalOpen = useGameStore(
    (state) => state.isPerkDraftModalOpen,
  );
  const pendingPerkDraft = useGameStore((state) => state.pendingPerkDraft);
  const perkDraftRerolled = useGameStore(
    (state) => state.perkDraftRerolled ?? false,
  );
  const player = useGameStore((state) => state.player);
  const runStatus = useGameStore((state) => state.runStatus);
  const blockingModal = useActiveBlockingModal();
  const hasActiveScorecard = useGameStore(
    (state) => state.activeScorecard !== null,
  );
  const closePerkDraftModal = useGameStore(
    (state) => state.closePerkDraftModal,
  );
  const rerollPerkDraft = useGameStore((state) => state.rerollPerkDraft);
  const selectPerk = useGameStore((state) => state.selectPerk);
  const addFlight = useCelebrationStore((state) => state.addFlight);
  const reduceMotion = useReducedMotion();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const commitTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (commitTimer.current !== null) window.clearTimeout(commitTimer.current);
    },
    [],
  );

  const draftPerks: PerkDefinition[] = (pendingPerkDraft ?? [])
    .map((id) => getPerkById(id))
    .filter((perk): perk is PerkDefinition => perk !== undefined);

  if (
    !isPerkDraftModalOpen ||
    blockingModal !== "perkDraft" ||
    hasActiveScorecard ||
    runStatus !== "active" ||
    player.pendingUpgrades <= 0 ||
    draftPerks.length === 0
  ) {
    return null;
  }

  const handleSelectPerk = (perk: PerkDefinition, card: HTMLElement) => {
    if (pickedId !== null) return;

    if (reduceMotion) {
      selectPerk(perk.id);
      return;
    }

    // The chosen card flies to the header badge while the others fall away.
    // The pick is committed after the fall, so the modal stays up for it.
    const rect = card.getBoundingClientRect();
    setPickedId(perk.id);
    addFlight({
      label: t(perk.nameKey),
      anchor: FEEDBACK_ANCHORS.perkBadge,
      from: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    });
    commitTimer.current = window.setTimeout(() => {
      commitTimer.current = null;
      selectPerk(perk.id);
      // Cleared on success too, so the next draft opens with all cards showing.
      setPickedId(null);
    }, PICK_COMMIT_MS);
  };

  const acquiredStacks = getAcquiredPerkStacks(player);
  const totalAcquired = player.acquiredPerks?.length ?? 0;
  const hasEnoughFocusToReroll =
    player.currentFocus >= PERK_DRAFT_REROLL_FOCUS_COST;
  const canReroll =
    !perkDraftRerolled && hasEnoughFocusToReroll && pickedId === null;

  const rerollLabel = perkDraftRerolled
    ? t("perks:modal.rerollUsed")
    : !hasEnoughFocusToReroll
      ? t("perks:modal.rerollNotEnoughFocus", {
          cost: PERK_DRAFT_REROLL_FOCUS_COST,
        })
      : t("perks:modal.rerollButton", {
          cost: PERK_DRAFT_REROLL_FOCUS_COST,
        });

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
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-xp/15 text-xp border-xp/40 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {t("perks:modal.pendingCount", { count: player.pendingUpgrades })}
            </span>
            <span className="text-text-muted">
              {t("perks:modal.chooseOneHint")}
            </span>
          </div>

          <button
            type="button"
            onClick={() => rerollPerkDraft()}
            disabled={!canReroll}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
              canReroll
                ? "bg-focus/10 text-focus border-focus/40 hover:bg-focus/20 cursor-pointer"
                : "border-border text-text-muted cursor-not-allowed opacity-60"
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            {rerollLabel}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {draftPerks.map((perk, index) => {
            const isRare = perk.rarity === "rare";
            const currentStacks = getPerkStackCount(player, perk.id);
            const isPicked = pickedId === perk.id;
            const isFallingAway = pickedId !== null && !isPicked;
            const dealDelay = reduceMotion ? 0 : index * DEAL_STAGGER_S;
            const flipDelay = dealDelay + DEAL_S;

            return (
              // Outer: the non-picked cards fall away once a pick is made.
              <motion.div
                key={perk.id}
                className="relative"
                animate={
                  isFallingAway
                    ? { opacity: 0, y: 24 }
                    : { opacity: isPicked ? 0 : 1, y: 0 }
                }
                transition={{ duration: FALL_S, ease: "easeIn" }}
              >
                {/* Inner: deals in face-down, then flips face up. */}
                <motion.div
                  className="relative h-full"
                  style={{ perspective: 900, transformStyle: "preserve-3d" }}
                  initial={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -28, rotateY: 180 }
                  }
                  animate={
                    reduceMotion
                      ? { opacity: 1 }
                      : { opacity: 1, y: 0, rotateY: 0 }
                  }
                  transition={{
                    opacity: { duration: DEAL_S, delay: dealDelay },
                    y: { duration: DEAL_S, delay: dealDelay, ease: "easeOut" },
                    rotateY: { duration: FLIP_S, delay: flipDelay, ease: "easeInOut" },
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="ui-card absolute inset-0 flex items-center justify-center"
                    style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                  >
                    <Sparkles className="text-xp h-6 w-6 opacity-70" />
                  </div>

                  <button
                    type="button"
                    onClick={(event) => handleSelectPerk(perk, event.currentTarget)}
                    aria-label={`${t(perk.nameKey)} — ${t(perk.effectSummaryKey)}`}
                    style={{ backfaceVisibility: "hidden" }}
                    className={`ui-card group relative flex h-full w-full cursor-pointer flex-col justify-between gap-3 p-3.5 text-left hover:-translate-y-0.5 active:scale-[0.98] ${
                      isRare
                        ? "border-warning/70 hover:border-warning ring-warning/20 ring-1"
                        : "hover:border-xp"
                    }`}
                  >
                    {isRare && (
                      // Rim glow: a one-off pulse after the flip, then a steady
                      // rim. Reduced motion keeps only the steady rim.
                      <motion.span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          borderRadius: "inherit",
                          boxShadow:
                            "0 0 0 2px var(--color-warning), 0 0 22px var(--color-warning)",
                        }}
                        initial={{ opacity: reduceMotion ? 0.35 : 0 }}
                        animate={
                          reduceMotion ? { opacity: 0.35 } : { opacity: [0, 1, 0.35] }
                        }
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { delay: flipDelay + FLIP_S, duration: 0.9, times: [0, 0.4, 1] }
                        }
                      />
                    )}
                    <div className="flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold tracking-wide uppercase">
                        <div className="flex flex-wrap items-center gap-1">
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
                          {perk.isTradeOff && (
                            <span className="bg-danger/10 text-danger border-danger/40 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px]">
                              <Scale className="h-2.5 w-2.5 shrink-0" />
                              {t("perks:modal.tradeOffBadge")}
                            </span>
                          )}
                        </div>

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
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        <div className="ui-surface flex flex-col gap-2 p-3">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="text-text">
              {t("perks:modal.buildSummaryTitle", { count: totalAcquired })}
            </span>
          </div>
          {acquiredStacks.length === 0 ? (
            <p className="text-text-muted text-xs">
              {t("perks:modal.buildSummaryEmpty")}
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {acquiredStacks.map(({ perk, stacks }) => (
                <span
                  key={perk.id}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                    perk.rarity === "rare"
                      ? "bg-warning/10 text-warning border-warning/40"
                      : "bg-xp/10 text-xp border-xp/30"
                  }`}
                >
                  {t(perk.nameKey)}
                  {stacks > 1 && (
                    <span className="font-mono text-[10px]">×{stacks}</span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default PerkDraftModal;
