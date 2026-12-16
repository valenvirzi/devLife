import { BookUp2, Keyboard, Speech } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  buildCoreStatsSummary,
  getStartingSkillsSnapshot,
  type CoreStatEntry,
} from "../../gameEngine/profileSummary";
import { useGameStore } from "../../store/useGameStore";

const STAT_META: Record<
  CoreStatEntry["id"],
  { titleKey: string; Icon: typeof Keyboard }
> = {
  programmingSkills: { titleKey: "stats.programming", Icon: Keyboard },
  softSkills: { titleKey: "stats.softSkills", Icon: Speech },
  learningSkills: { titleKey: "stats.learning", Icon: BookUp2 },
};

const ProfileCoreStats = () => {
  const { t } = useTranslation("common");
  const player = useGameStore((state) => state.player);
  const stats = useGameStore((state) => state.stats);
  const backgroundId = useGameStore((state) => state.backgroundId);

  const startingSkills = getStartingSkillsSnapshot({ stats, backgroundId });
  const coreStats = buildCoreStatsSummary(player, startingSkills);

  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-lg font-semibold">{t("profile.coreStatsHeading")}</h2>
      <ul className="grid grid-cols-3 gap-2.5">
        {coreStats.map(({ id, value, delta }) => {
          const { titleKey, Icon } = STAT_META[id];
          return (
            <li
              key={id}
              className="ui-card flex flex-col items-center gap-1 p-3 text-center"
            >
              <Icon className="text-primary h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-text font-mono text-2xl leading-none font-black">
                {value}
              </span>
              <span className="text-text-muted text-[11px] font-semibold">
                {t(titleKey)}
              </span>
              {delta !== 0 && (
                <span
                  className={`font-mono text-[10px] font-bold ${
                    delta > 0 ? "text-success" : "text-error"
                  }`}
                >
                  {delta > 0
                    ? t("profile.skillDeltaThisRun", { delta })
                    : t("profile.skillDeltaNegative", { delta })}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default ProfileCoreStats;
