import { useTranslation } from "react-i18next";
import {
  buildSkillGroups,
  getStartingSkillsSnapshot,
} from "../../gameEngine/profileSummary";
import { useGameStore } from "../../store/useGameStore";

const TIER_MARKS = [25, 50, 75, 100] as const;

const PlayerSkillsSection = () => {
  const { t } = useTranslation("common");
  const player = useGameStore((state) => state.player);
  const stats = useGameStore((state) => state.stats);
  const backgroundId = useGameStore((state) => state.backgroundId);

  const startingSkills = getStartingSkillsSnapshot({ stats, backgroundId });
  const groups = buildSkillGroups(player, startingSkills);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("profile.skillsHeading")}</h2>
        <span
          className="text-text-muted font-mono text-[11px]"
          title={t("profile.skillTiersHint", {
            defaultValue: "Skill tier milestones (25, 50, 75, 100)",
          })}
        >
          {t("profile.skillTiersLabel", { defaultValue: "Tiers:" })}{" "}
          {TIER_MARKS.join(" · ")}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {groups.map(({ groupId, entries }) => (
          <div key={groupId} className="ui-card flex flex-col gap-2.5 p-3.5">
            <h3 className="text-text-muted text-xs font-bold tracking-wide uppercase">
              {t(`profile.skillGroups.${groupId}`)}
            </h3>

            <ul className="flex flex-col gap-2.5">
              {entries.map((entry) => {
                const clampedPercent = Math.max(0, Math.min(100, entry.level));
                return (
                  <li key={entry.id} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-text font-semibold">
                        {t(`skills.${entry.id}`)}
                      </span>
                      <div className="flex items-baseline gap-2">
                        {entry.delta !== 0 && (
                          <span
                            className={`font-mono text-[11px] font-semibold ${
                              entry.delta > 0 ? "text-success" : "text-error"
                            }`}
                          >
                            {entry.delta > 0
                              ? t("profile.skillDeltaThisRun", {
                                  delta: entry.delta,
                                })
                              : t("profile.skillDeltaNegative", {
                                  delta: entry.delta,
                                })}
                          </span>
                        )}
                        <span className="text-text font-mono font-bold">
                          {entry.level}
                          <span className="text-text-muted font-normal">
                            /100
                          </span>
                        </span>
                      </div>
                    </div>

                    <div
                      className="ui-progress-track relative h-2.5 w-full"
                      role="progressbar"
                      aria-valuenow={clampedPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={t(`skills.${entry.id}`)}
                    >
                      <div
                        className="bg-xp h-full rounded-full transition-all duration-300"
                        style={{ width: `${clampedPercent}%` }}
                      />
                      {TIER_MARKS.slice(0, 3).map((mark) => (
                        <span
                          key={mark}
                          aria-hidden="true"
                          className="bg-border/80 pointer-events-none absolute top-0 bottom-0 w-px"
                          style={{ left: `${mark}%` }}
                        />
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};

export default PlayerSkillsSection;
