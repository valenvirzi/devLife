import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { ArrowBigUpDash, BookOpen, Code2 } from "lucide-react";
import DifficultyIndicator from "./DifficultyIndicator";
import CourseFinalProject from "./CourseFinalProject";

const RING_RADIUS = 18;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const CurrentCourse = () => {
  const { t } = useTranslation(["common", "courses"]);
  const { currentCourse, currentCourseFinalProject } = useGameStore();

  if (!currentCourse) return null;

  const totalDuration = Math.max(1, currentCourse.difficulty * 2);
  const remainingWeeks = Math.max(0, currentCourse.duration);
  const isComplete = currentCourseFinalProject
    ? currentCourseFinalProject.currentProgress >=
      currentCourseFinalProject.requiredProgress
    : false;
  const ringFraction = isComplete
    ? 1
    : Math.min(1, remainingWeeks / totalDuration);
  const ringStrokeClass = isComplete
    ? "stroke-success"
    : remainingWeeks <= 1
      ? "stroke-error"
      : remainingWeeks <= 2
        ? "stroke-warning"
        : "stroke-primary";

  const skills =
    currentCourse.skillImpact[
      currentCourse.category as keyof typeof currentCourse.skillImpact
    ];
  const programmingBonus =
    currentCourse.cost > 0 && currentCourse.difficulty >= 3 ? 1 : 0;

  return (
    <section className="ui-card flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">
              {t(`courses:courses.${currentCourse.titlePrefix}`)}{" "}
              {t(`skills.${currentCourse.tech}`)}
            </h3>
            <span className="bg-surface-muted text-text-muted rounded px-1.5 py-0.5 text-xs font-medium">
              {currentCourse.cost === 0
                ? t("courses:courses.free")
                : t("courses:courses.paid")}
            </span>
          </div>
          <DifficultyIndicator difficulty={currentCourse.difficulty} />
        </div>

        {/* Deadline ring */}
        <div
          role="img"
          aria-label={t("courses:courses.weeksLeft", { count: remainingWeeks })}
          className="relative flex h-12 w-12 shrink-0 items-center justify-center"
        >
          <svg
            viewBox="0 0 44 44"
            className="absolute inset-0 -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="22"
              cy="22"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="4"
              className="stroke-border"
            />
            <circle
              cx="22"
              cy="22"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - ringFraction)}
              className={ringStrokeClass}
            />
          </svg>
          <span
            className={`font-mono text-xs font-bold ${
              !isComplete && remainingWeeks <= 1
                ? "text-error"
                : "text-text"
            }`}
          >
            {remainingWeeks}w
          </span>
        </div>
      </div>

      <CourseFinalProject />

      {/* Reward preview chips */}
      <div className="flex flex-col gap-1.5">
        <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
          {t("common.rewards")}
        </span>
        <ul className="flex flex-wrap items-center gap-2 text-xs">
          {skills
            ? Object.entries(skills).map(([tech, impact]) => (
                <li
                  key={`${tech}-${impact}`}
                  className="border-border bg-surface-muted/60 text-text inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold"
                >
                  <ArrowBigUpDash
                    className="text-xp h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  <span>
                    {t(`skills.${tech}`)} +{impact}
                  </span>
                </li>
              ))
            : null}
          <li className="border-border bg-surface-muted/60 text-text inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold">
            <ArrowBigUpDash
              className="text-xp h-3.5 w-3.5"
              aria-hidden="true"
            />
            <span>+{currentCourse.rewardExp} XP</span>
          </li>
          <li className="border-border bg-surface-muted/60 text-primary inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("stats.learning")} +1</span>
          </li>
          {programmingBonus > 0 && (
            <li className="border-border bg-surface-muted/60 text-accent inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold">
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {t("stats.programmingSkills")} +{programmingBonus}
              </span>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
};

export default CurrentCourse;
