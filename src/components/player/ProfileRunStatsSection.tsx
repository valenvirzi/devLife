import {
  Award,
  CheckCircle2,
  Flame,
  Gamepad2,
  GraduationCap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameGrade } from "../../gameEngine/interfaces/Persistence";
import { buildRunStatsSummary } from "../../gameEngine/profileSummary";
import { useGameStore } from "../../store/useGameStore";

const GRADE_ORDER: readonly MinigameGrade[] = ["S", "A", "B", "C", "F"];

const GRADE_STYLES: Record<MinigameGrade, string> = {
  S: "border-warning/60 bg-warning/15 text-warning",
  A: "border-success/60 bg-success/15 text-success",
  B: "border-accent/60 bg-accent/15 text-accent",
  C: "border-xp/60 bg-xp/15 text-xp",
  F: "border-error/60 bg-error/15 text-error",
};

const ProfileRunStatsSection = () => {
  const { t } = useTranslation("common");
  const totalTasksCompleted = useGameStore(
    (state) => state.totalTasksCompleted,
  );
  const promotionsEarned = useGameStore((state) => state.promotionsEarned);
  const player = useGameStore((state) => state.player);
  const minigameStats = useGameStore((state) => state.minigameStats);

  const summary = buildRunStatsSummary({
    totalTasksCompleted,
    promotionsEarned,
    player,
    minigameStats,
  });

  const tiles = [
    {
      key: "tasksCompleted",
      value: summary.tasksCompleted,
      Icon: CheckCircle2,
    },
    {
      key: "coursesCompleted",
      value: summary.coursesCompleted,
      Icon: GraduationCap,
    },
    {
      key: "promotionsEarned",
      value: summary.promotionsEarned,
      Icon: Award,
    },
    {
      key: "minigameRounds",
      value: summary.minigameRounds,
      Icon: Gamepad2,
    },
  ];

  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-lg font-semibold">{t("profile.runStatsHeading")}</h2>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map(({ key, value, Icon }) => (
          <li
            key={key}
            className="ui-card flex flex-col items-center gap-1 p-3 text-center"
          >
            <Icon className="text-accent h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-text font-mono text-xl leading-none font-black">
              {value}
            </span>
            <span className="text-text-muted text-[11px] font-semibold">
              {t(`profile.runStats.${key}`)}
            </span>
          </li>
        ))}
      </ul>

      <div className="ui-card flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-text-muted font-semibold uppercase">
            {t("profile.runStats.minigameGrades")}
          </span>
          {summary.minigameBestStreak > 0 && (
            <span className="text-warning inline-flex items-center gap-1 font-semibold">
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t("profile.runStats.bestStreak", {
                count: summary.minigameBestStreak,
              })}
            </span>
          )}
        </div>

        {summary.minigameRounds === 0 ? (
          <p className="text-text-muted text-xs">
            {t("profile.runStats.noMinigamesYet")}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {GRADE_ORDER.map((grade) => (
              <span
                key={grade}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-bold ${GRADE_STYLES[grade]}`}
              >
                <span>{grade}</span>
                <span className="opacity-80">
                  ×{summary.minigameGrades[grade]}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default ProfileRunStatsSection;
