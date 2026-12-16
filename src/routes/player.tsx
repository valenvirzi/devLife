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
  const [activeTab, setActiveTab] = useState<"current-run" | "career">(
    "current-run",
  );
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);

  const handleSubmitName = (newName: string) => {
    setIsEditNameOpen(false);
    changePlayerName(newName);
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4 sm:p-5">
      <ProfileIdentityHeader
        onEditName={() => setIsEditNameOpen(true)}
        onOpenPerkDraft={openPerkDraftModal}
      />

      <div
        role="tablist"
        aria-label={t("player.tabs.label", { defaultValue: "Profile sections" })}
        className="ui-segmented relative flex w-full p-1"
      >
        <div
          aria-hidden="true"
          className={`ui-segmented-thumb absolute top-1 bottom-1 w-[calc(50%-4px)] transition-all duration-200 ease-in-out ${
            activeTab === "current-run" ? "left-1" : "left-1/2"
          }`}
        />
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "current-run"}
          onClick={() => setActiveTab("current-run")}
          className={`relative z-10 flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-md px-3 text-sm font-semibold transition-colors duration-200 ${
            activeTab === "current-run"
              ? "text-button-text"
              : "text-text-muted hover:text-text"
          }`}
        >
          {t("player.tabs.currentRun", { defaultValue: "Current Run" })}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "career"}
          onClick={() => setActiveTab("career")}
          className={`relative z-10 flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-md px-3 text-sm font-semibold transition-colors duration-200 ${
            activeTab === "career"
              ? "text-button-text"
              : "text-text-muted hover:text-text"
          }`}
        >
          {t("player.tabs.career", { defaultValue: "Career" })}
        </button>
      </div>

      {activeTab === "current-run" ? (
        <div role="tabpanel" className="flex flex-col gap-5">
          <ProfileCoreStats />
          <PlayerSkillsSection />
          <ActivePerksSection />
          <ProfileRunStatsSection />
        </div>
      ) : (
        <div role="tabpanel" className="flex flex-col gap-5">
          <ProfileAchievementsPreview
            onOpenAchievements={() => setIsAchievementsOpen(true)}
          />
          <CareerHistorySection />
        </div>
      )}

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
