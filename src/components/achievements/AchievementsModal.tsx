import { Trophy } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENTS,
  type AchievementDefinition,
} from "../../gameEngine/achievements";
import { describeReward } from "../../feedback/celebrationMap";
import { useGameStore } from "../../store/useGameStore";
import { Modal } from "../modals";
import ProgressRing from "./ProgressRing";

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TIER_CLASS: Record<AchievementDefinition["tier"], string> = {
  bronze: "text-warning",
  silver: "text-text-muted",
  gold: "text-accent",
};

/** The Achievements screen (GDD 04): badges by category, rings on locked ones. */
export default function AchievementsModal({
  isOpen,
  onClose,
}: AchievementsModalProps) {
  const { t } = useTranslation("achievements");
  const state = useGameStore();
  const unlockedCount = ACHIEVEMENTS.filter(
    (def) => state.achievements.unlocked[def.id],
  ).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("achievements.title")}
      description={t("achievements.summary", {
        unlocked: unlockedCount,
        total: ACHIEVEMENTS.length,
      })}
      size="lg"
    >
      <div className="flex max-h-[70vh] flex-col gap-5 overflow-y-auto pr-1">
        {ACHIEVEMENT_CATEGORIES.map((category) => (
          <section key={category} className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">
              {t(`achievements.categories.${category}`)}
            </h3>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ACHIEVEMENTS.filter((def) => def.category === category).map(
                (def) => {
                  const isUnlocked = Boolean(state.achievements.unlocked[def.id]);
                  const { current, target } = def.progress(state);
                  const isHidden = def.hidden && !isUnlocked;
                  const name = isHidden
                    ? t("achievements.hiddenName")
                    : t(`achievements.items.${def.id}.name`);
                  const percent = Math.round(
                    (isUnlocked ? 1 : current / target) * 100,
                  );
                  return (
                    <li
                      key={def.id}
                      className={`${
                        isUnlocked ? "ui-card" : "ui-surface"
                      } flex items-center gap-3 p-3`}
                    >
                      <ProgressRing
                        current={current}
                        target={target}
                        unlocked={isUnlocked}
                        icon={isUnlocked ? Trophy : undefined}
                        label={t("achievements.ringLabel", { name, percent })}
                      />
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p
                          className={`text-sm font-bold ${
                            isUnlocked ? "text-text" : "text-text-muted"
                          }`}
                        >
                          {name}
                        </p>
                        <p className="text-text-muted text-xs text-pretty">
                          {isHidden
                            ? t("achievements.hiddenHint")
                            : t(`achievements.items.${def.id}.description`)}
                        </p>
                        {!isHidden && def.reward && (
                          <p className="text-accent text-xs">
                            {describeReward(def.reward)}
                          </p>
                        )}
                        <p className="text-xs">
                          <span className={`font-semibold ${TIER_CLASS[def.tier]}`}>
                            {t(`achievements.tiers.${def.tier}`)}
                          </span>
                          <span className="text-text-muted">
                            {" · "}
                            {isUnlocked
                              ? t("achievements.statusUnlocked")
                              : isHidden
                                ? t("achievements.statusLocked")
                                : t("achievements.progressLabel", {
                                    current: Math.floor(current),
                                    target,
                                  })}
                          </span>
                        </p>
                      </div>
                    </li>
                  );
                },
              )}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}
