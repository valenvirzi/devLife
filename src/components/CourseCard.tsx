import { ArrowBigUpDash, Clock, Zap } from "lucide-react";
import type { Course } from "../gameEngine/interfaces/Course";
import DifficultyIndicator from "./DifficultyIndicator";
import { isCourseAvailable } from "../gameEngine/isCourseAvailable";
import { useGameStore } from "../store/useGameStore";

const CourseCard = (course: Course) => {
  const { player, updateCurrentCourse, generateNewCourseFinalProject } =
    useGameStore();
  const available = isCourseAvailable(player, course);

  const handleStartCourse = () => {
    if (available && player.money >= course.cost) {
      // TODO: Deduct money and start the course if cost > 0
      updateCurrentCourse(course);
      generateNewCourseFinalProject();
    }
  };

  // TODO: Translate the text in the card with i18n

  return (
    <article className="border-border text-text bg-background relative flex min-w-60 flex-col justify-between gap-2 rounded-lg border-2 px-4 py-3 font-sans">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold">
          {course.titlePrefix} {course.tech.toLocaleUpperCase()}
        </h3>
        <DifficultyIndicator difficulty={course.difficulty} />
      </div>
      <div className="divide-border border-border grid grid-cols-2 divide-x border-y">
        <div className="flex flex-col justify-between gap-1 py-2 pr-2 text-xs">
          <span className="text-text-muted font-semibold uppercase">
            Progress cost
          </span>
          <div className="text-energy-stat flex items-center gap-1">
            <Zap className="h-4 w-4" />
            <span>{course.statImpact.energy}</span>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-1 py-2 pl-2 text-xs">
          <span className="text-text-muted font-semibold uppercase">
            Duration
          </span>
          <div className="text-warning flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <p> {course.duration} weeks</p>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-1 text-sm">
        <span className="text-text-muted font-semibold uppercase">
          On complete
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
                        {tech.toUpperCase()}: +{impact}
                      </span>
                    </li>
                  );
                })
              : "No skills";
          })()}
        </ul>
      </div>
      <button
        className={`bg-button text-button-text rounded-sm p-2 font-semibold ${available ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
        disabled={!available || player.money < course.cost}
        type="button"
        onClick={handleStartCourse}
      >
        {/* TODO: Use i18n here to translate the text */}
        {available
          ? course.cost === 0
            ? "Start Course"
            : `Buy for $${course.cost}`
          : "Locked"}
      </button>
    </article>
  );
};

export default CourseCard;
