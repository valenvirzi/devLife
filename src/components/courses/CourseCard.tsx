import { ArrowBigUpDash, Clock, Zap } from "lucide-react";
import type { Course } from "../../gameEngine/interfaces/Course";
import DifficultyIndicator from "./DifficultyIndicator";
import { isCourseAvailable } from "../../gameEngine/isCourseAvailable";
import { useGameStore } from "../../store/useGameStore";
import { useTranslation } from "react-i18next";

const CourseCard = (course: Course) => {
  const { player, updateCurrentCourse, generateNewCourseFinalProject } =
    useGameStore();
  const { t } = useTranslation();
  const available = isCourseAvailable(player, course);

  const handleStartCourse = () => {
    if (available && player.money >= course.cost) {
      // TODO: Deduct money and start the course if cost > 0

      updateCurrentCourse(course);
      generateNewCourseFinalProject();
    }
  };

  let borderColor = "";
  switch (course.difficulty) {
    case 1:
      borderColor = "border-green-500";
      break;
    case 2:
      borderColor = "border-lime-500";
      break;
    case 3:
      borderColor = "border-yellow-400";
      break;
    case 4:
      borderColor = "border-orange-400";
      break;
    case 5:
      borderColor = "border-red-500";
      break;
    default:
      borderColor = "border-gray-400";
  }

  return (
    <article
      className={`${borderColor} text-text bg-background relative flex min-w-60 flex-col justify-between gap-2 rounded-lg border-2 px-4 py-3 pt-4 font-sans`}
    >
      <div className="bg-background absolute -top-3 left-2 flex items-center gap-2 px-2 font-semibold">
        {/* {Icon && <Icon className="h-4 w-4" />} */}
        <span className="text-text-muted">{t(`skills.${course.tech}`)}</span>
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold">
          {t(`courses:courses.${course.titlePrefix}`)}{" "}
          {t(`skills.${course.tech}`)}
        </h3>
        <DifficultyIndicator difficulty={course.difficulty} />
      </div>
      <div className="divide-border border-border grid grid-cols-2 divide-x border-y">
        <div className="flex flex-col justify-between gap-1 py-2 pr-2 text-xs">
          <span className="text-text-muted font-semibold uppercase">
            {t("courses:courses.progressCost")}
          </span>
          <div className="text-energy-stat flex items-center gap-1">
            <Zap className="h-4 w-4" />
            <span>{course.statImpact.energy}</span>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-1 py-2 pl-2 text-xs">
          <span className="text-text-muted font-semibold uppercase">
            {t("courses:courses.duration")}
          </span>
          <div className="text-warning flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <p>
              {course.duration} {t("courses:courses.weeks")}
            </p>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-1 text-sm">
        <span className="text-text-muted font-semibold uppercase">
          {t("courses:courses.onCompletion")}
        </span>
        <ul className="font-semibold">
          {(() => {
            const skills =
              course.skillImpact[
                course.category as keyof typeof course.skillImpact
              ];
            return skills
              ? Object.entries(skills).map(([tech, impact]) => {
                  return (
                    <li
                      key={`${tech}-${impact}`}
                      className="flex items-center gap-1"
                    >
                      <ArrowBigUpDash className="text-xp h-5 w-5" />
                      <span>
                        {t(`skills.${tech}`)}: +{impact}
                      </span>
                    </li>
                  );
                })
              : t("courses:courses.noSkills");
          })()}
        </ul>
      </div>
      <button
        className={`bg-button text-button-text rounded-sm p-2 font-semibold ${available ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
        disabled={!available || player.money < course.cost}
        type="button"
        onClick={handleStartCourse}
      >
        {available
          ? course.cost === 0
            ? t("courses:courses.startCourse")
            : `${t("courses:courses.buyFor")} $${course.cost}`
          : t("courses:courses.locked")}
      </button>
    </article>
  );
};

export default CourseCard;
