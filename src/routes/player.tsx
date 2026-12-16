import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../store/useGameStore";
import { InputModal } from "../components/modals";
import ProfileIdentityHeader from "../components/player/ProfileIdentityHeader";
import ProfileCoreStats from "../components/player/ProfileCoreStats";
import PlayerSkillsSection from "../components/player/PlayerSkillsSection";
import ActivePerksSection from "../components/perks/ActivePerksSection";
import ProfileRunStatsSection from "../components/player/ProfileRunStatsSection";
import ProfileAchievementsPreview from "../components/player/ProfileAchievementsPreview";
import CareerHistorySection from "../components/career/CareerHistorySection";
import AchievementsModal from "../components/achievements/AchievementsModal";

export const Route = createFileRoute("/player")({
  component: RouteComponent,
});

function RouteComponent() {
  const { player, changePlayerName, openPerkDraftModal } = useGameStore();
  const { t } = useTranslation("common");
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);

  const handleSubmitName = (newName: string) => {
    setIsEditNameOpen(false);
    changePlayerName(newName);
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-4 sm:p-5">
      <ProfileIdentityHeader
        onEditName={() => setIsEditNameOpen(true)}
        onOpenPerkDraft={openPerkDraftModal}
      />

      <ProfileCoreStats />
      <PlayerSkillsSection />
      <ActivePerksSection />
      <ProfileRunStatsSection />
      <ProfileAchievementsPreview
        onOpenAchievements={() => setIsAchievementsOpen(true)}
      />
      <CareerHistorySection />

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

      <AchievementsModal
        isOpen={isAchievementsOpen}
        onClose={() => setIsAchievementsOpen(false)}
      />
    </main>
  );
}
