import { ChevronRight, Trophy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ACHIEVEMENTS } from "../../gameEngine/achievements";
import { useGameStore } from "../../store/useGameStore";
import ProgressRing from "../achievements/ProgressRing";

interface ProfileAchievementsPreviewProps {
  onOpenAchievements: () => void;
}

const PREVIEW_COUNT = 6;

const ProfileAchievementsPreview = ({
  onOpenAchievements,
}: ProfileAchievementsPreviewProps) => {
  const { t } = useTranslation(["common", "achievements"]);
  const state = useGameStore();

  const unlockedCount = ACHIEVEMENTS.filter(
    (def) => state.achievements.unlocked[def.id],
  ).length;

  // Show unlocked achievements first, then in-progress ones
  const sortedPreview = [...ACHIEVEMENTS]
    .sort((a, b) => {
      const aUnlocked = state.achievements.unlocked[a.id] ? 1 : 0;
      const bUnlocked = state.achievements.unlocked[b.id] ? 1 : 0;
      return bUnlocked - aUnlocked;
    })
    .slice(0, PREVIEW_COUNT);

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="text-warning h-5 w-5 shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-semibold">
            {t("profile.achievementsPreview.heading")}
          </h2>
        </div>
        <span className="text-text-muted text-xs font-semibold">
          {t("profile.achievementsPreview.unlockedCount", {
            unlocked: unlockedCount,
            total: ACHIEVEMENTS.length,
          })}
        </span>
      </div>

      <button
        type="button"
        onClick={onOpenAchievements}
        className="ui-card flex cursor-pointer flex-col gap-3 p-3.5 text-left transition-opacity hover:opacity-95"
      >
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {sortedPreview.map((def) => {
            const isUnlocked = Boolean(state.achievements.unlocked[def.id]);
            const { current, target } = def.progress(state);
            const isHidden = def.hidden && !isUnlocked;
            const name = isHidden
              ? t("achievements:achievements.hiddenName")
              : t(`achievements:achievements.items.${def.id}.name`);
            const percent = Math.round(
              (isUnlocked ? 1 : current / target) * 100,
            );
            return (
              <div
                key={def.id}
                className={`flex flex-col items-center gap-1 text-center ${
                  isUnlocked ? "" : "opacity-75"
                }`}
              >
                <ProgressRing
                  current={current}
                  target={target}
                  unlocked={isUnlocked}
                  icon={isUnlocked ? Trophy : undefined}
                  label={t("achievements:achievements.ringLabel", {
                    name,
                    percent,
                  })}
                />
                <span className="text-text line-clamp-1 w-full text-[10px] font-semibold">
                  {name}
                </span>
              </div>
            );
          })}
        </div>

        <div className="text-accent flex items-center justify-end gap-1 text-xs font-bold">
          <span>{t("profile.achievementsPreview.viewAll")}</span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </div>
      </button>
    </section>
  );
};

export default ProfileAchievementsPreview;
