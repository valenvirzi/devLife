import { useState } from "react";
import { ArrowBigUpDash, Clock, Zap } from "lucide-react";
import type { Course } from "../../gameEngine/interfaces/Course";
import DifficultyIndicator from "./DifficultyIndicator";
import { isCourseAvailable } from "../../gameEngine/isCourseAvailable";
import { getFreeCourseTier } from "../../gameEngine/runSetup";
import { useGameStore } from "../../store/useGameStore";
import { useTranslation } from "react-i18next";
import { isCourseCompleted } from "../../gameEngine/isCourseCompleted";
import { ConfirmModal } from "../modals";
import { Pressable } from "../motion/Pressable";

const CourseCard = (course: Course) => {
  const { player, currentCourse, enrollInCourse, backgroundId } = useGameStore();
  const { t } = useTranslation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const available = isCourseAvailable(
    player,
    course,
    getFreeCourseTier(backgroundId),
  );
  const completed = isCourseCompleted(player, course);
  const currentlyEnrolled = currentCourse?.id === course.id;

  // Disabled-with-reason (GDD 05): an unaffordable or locked course says why.
  const notEnoughMoney =
    available && !completed && !currentlyEnrolled && course.cost > 0 && player.money < course.cost;
  const isDisabled = !available || currentlyEnrolled || completed || notEnoughMoney;

  const getButtonLabel = () => {
    if (completed) return t("courses:courses.completed");
    if (currentlyEnrolled) return t("courses:courses.inProgress");
    if (!available) return t("courses:courses.lockedReason");
    if (notEnoughMoney) {
      return t("courses:courses.shortBy", { short: course.cost - player.money });
    }
    if (course.cost === 0) return t("courses:courses.startCourse");
    return `${t("courses:courses.buyFor")} $${course.cost}`;
  };

  const executeEnrollment = () => {
    enrollInCourse(course);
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
  };

  return (
    <article
      className="ui-card relative flex min-w-60 flex-col justify-between gap-2 px-4 py-3 pt-4 font-sans text-pretty"
    >
      <div className="bg-surface absolute -top-3 left-2 flex items-center gap-2 px-2 font-semibold">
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
      <Pressable
        className={`ui-button-primary p-2 font-semibold ${isDisabled ? "" : "cursor-pointer"}`}
        disabled={isDisabled}
        type="button"
        onClick={handleStartCourse}
      >
        {getButtonLabel()}
      </Pressable>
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
