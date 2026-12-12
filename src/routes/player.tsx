import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useGameStore } from "../store/useGameStore";
import {
  ArrowBigUpDash,
  BookUp2,
  FlaskConical,
  Keyboard,
  Pencil,
  Speech,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import ProgressBarStatSection from "../components/player/ProgressBarStatSection";
import { getXpForNextLevel } from "../gameEngine/xpFormulas";
import PlayerSkillsSection from "../components/player/PlayerSkillsSection";
import { InputModal } from "../components/modals";
import ActivePerksSection from "../components/perks/ActivePerksSection";
import { toast } from "../store/useToastStore";
import DecompressButton from "../components/DecompressButton";
import CareerGoalCard from "../components/career/CareerGoalCard";
import CareerHistorySection from "../components/career/CareerHistorySection";

export const Route = createFileRoute("/player")({
  component: RouteComponent,
});

function RouteComponent() {
  const { player, changePlayerName, openPerkDraftModal } = useGameStore();
  const { t } = useTranslation(["common", "perks", "errors"]);
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);

  const handleOpenPerkDraft = () => {
    const result = openPerkDraftModal();
    if (!result.success) {
      toast.error(
        t(`errors:${result.error}`, { defaultValue: t("errors:unknown") }),
      );
    }
  };

  const handleSubmitName = (newName: string) => {
    setIsEditNameOpen(false);
    changePlayerName(newName);
    toast.success(t("common.playerNameUpdated"));
  };

  const xp = {
    title: "stats.xp",
    current: player.currentXp,
    max: getXpForNextLevel(player.level),
    border: "border-xp",
    bg: "bg-xp",
    icon: FlaskConical,
  };

  const attributes = [
    {
      title: "stats.programming",
      icon: Keyboard,
      border: "border-primary",
      color: "primary",
      current: player.programmingSkills,
      max: 100,
    },
    {
      title: "stats.softSkills",
      icon: Speech,
      border: "border-primary",
      color: "primary",
      current: player.softSkills,
      max: 100,
    },
    {
      title: "stats.learning",
      icon: BookUp2,
      border: "border-primary",
      color: "primary",
      current: player.learningSkills,
      max: 100,
    },
  ];

  return (
    <main className="flex flex-col gap-2 p-5">
      <button
        type="button"
        onClick={() => setIsEditNameOpen(true)}
        className="flex cursor-pointer items-center gap-2 self-start"
      >
        <h1 className="text-3xl font-semibold">{player.name}</h1>
        <Pencil className="h-4 w-4" />
      </button>
      <InputModal
        isOpen={isEditNameOpen}
        title={t("common.editPlayerNameTitle")}
        label={t("common.editPlayerNameLabel")}
        initialValue={player.name}
        placeholder={t("common.editPlayerNamePlaceholder")}
        emptyErrorMessage={t("common.editPlayerNameEmptyError")}
        onSubmit={handleSubmitName}
        onCancel={() => setIsEditNameOpen(false)}
      />
      <section className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">
          {t("perks:profile.experienceHeading")}
        </h2>
        <div className="flex gap-2 py-2 text-sm">
          <ProgressBarStatSection
            border={xp.border}
            bg={xp.bg}
            title={xp.title}
            current={xp.current}
            max={xp.max}
            icon={xp.icon}
          />
          <button
            className={`relative flex items-center justify-center border ${xp.border} bg-xp/20 mt-2 aspect-square rounded-lg p-4 text-sm font-semibold transition-all ${player.pendingUpgrades > 0 ? "animate-pulse cursor-pointer active:scale-95" : "cursor-not-allowed opacity-70"}`}
            disabled={player.pendingUpgrades <= 0}
            onClick={handleOpenPerkDraft}
            aria-label={t("perks:header.claimUpgradeAria", {
              count: player.pendingUpgrades,
            })}
            title={t("perks:header.claimUpgradeTooltip")}
            type="button"
          >
            <ArrowBigUpDash className={`h-8 w-8`} />
            {player.pendingUpgrades > 0 ? (
              <span className="bg-xp absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-xs text-white">
                {player.pendingUpgrades}
              </span>
            ) : null}
          </button>
        </div>
      </section>

      <hr className="border-border" />
      <CareerGoalCard />
      <hr className="border-border" />
      <ActivePerksSection />
      <hr className="border-border" />
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{t("stats.recovery")}</h2>
        <DecompressButton />
      </section>
      <hr className="border-border" />
      <section className="flex flex-col">
        <h2 className="text-lg font-semibold">{t("stats.attributes")}</h2>
        <ul className="flex flex-col gap-2 py-2 text-sm">
          {attributes.map((attr) => (
            <li key={attr.title}>
              <ProgressBarStatSection
                border={attr.border}
                bg={`bg-${attr.color}`}
                title={attr.title}
                current={attr.current}
                max={attr.max}
                icon={attr.icon}
              />
            </li>
          ))}
        </ul>
      </section>
      <hr className="border-border" />
      <PlayerSkillsSection />
      <hr className="border-border" />
      <CareerHistorySection />
    </main>
  );
}
