import { useState } from "react";
import { ArrowBigUpDash, Clock, Zap } from "lucide-react";
import type { Course } from "../../gameEngine/interfaces/Course";
import DifficultyIndicator from "./DifficultyIndicator";
import { isCourseAvailable } from "../../gameEngine/isCourseAvailable";
import { useGameStore } from "../../store/useGameStore";
import { useTranslation } from "react-i18next";
import { isCourseCompleted } from "../../gameEngine/isCourseCompleted";
import { toast } from "../../store/useToastStore";
import { ConfirmModal } from "../modals";

const CourseCard = (course: Course) => {
  const {
    player,
    currentCourse,
    enrollInCourse,
    generateNewCourseFinalProject,
  } = useGameStore();
  const { t } = useTranslation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const available = isCourseAvailable(player, course);
  const completed = isCourseCompleted(player, course);
  const currentlyEnrolled = currentCourse?.id === course.id;

  const isDisabled = !available || currentlyEnrolled || completed;

  const getButtonLabel = () => {
    if (completed) return t("courses:courses.completed");
    if (currentlyEnrolled) return t("courses:courses.inProgress");
    if (!available) return t("courses:courses.locked");
    if (course.cost === 0) return t("courses:courses.startCourse");
    return `${t("courses:courses.buyFor")} $${course.cost}`;
  };

  const executeEnrollment = () => {
    const result = enrollInCourse(course);
    if (result.success) {
      generateNewCourseFinalProject();
      toast.success(t("courses:courses.enrolled"));
    } else {
      toast.error(
        result.error ? t(`errors:${result.error}`) : t("errors:unknown"),
      );
    }
  };

  const handleStartCourse = () => {
    const shouldConfirmReplacement =
      !!currentCourse && currentCourse.id !== course.id;

    if (shouldConfirmReplacement) {
      setIsConfirmOpen(true);
      return;
    }

    executeEnrollment();
  };

  const handleConfirmReplace = () => {
    setIsConfirmOpen(false);
    executeEnrollment();
  };

  const handleCancelReplace = () => {
    setIsConfirmOpen(false);
    toast.info(t("courses:courses.enrollmentCancelled"));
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
      className={`${borderColor} text-text bg-background relative flex min-w-60 flex-col justify-between gap-2 rounded-lg border px-4 py-3 pt-4 font-sans text-pretty`}
    >
      <div className="bg-background absolute -top-3 left-2 flex items-center gap-2 px-2 font-semibold">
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
        <span className="text-text-muted text-xs font-semibold uppercase">
          {t("common.rewards")}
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
          <li className="flex items-center gap-1">
            <ArrowBigUpDash className="text-xp h-5 w-5" />
            <span className="font-semibold">XP: +{course.rewardExp}</span>
          </li>
          <li className="flex items-center gap-1">
            <ArrowBigUpDash className="text-xp h-5 w-5" />
            <span className="font-semibold">{t("stats.learning")}: +1</span>
          </li>
        </ul>
      </div>
      <button
        className={`bg-button text-button-text rounded-sm p-2 font-semibold transition-all active:scale-95 ${isDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
        disabled={isDisabled}
        type="button"
        onClick={handleStartCourse}
      >
        {getButtonLabel()}
      </button>
      <ConfirmModal
        isOpen={isConfirmOpen}
        title={t("courses:courses.replaceCourseTitle")}
        message={t("courses:courses.replaceCourseConfirm")}
        variant="warning"
        onConfirm={handleConfirmReplace}
        onCancel={handleCancelReplace}
      />
    </article>
  );
};

export default CourseCard;
