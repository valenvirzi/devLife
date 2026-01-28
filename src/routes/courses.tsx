import { createFileRoute } from "@tanstack/react-router";
import { t } from "i18next";
// import { useGameStore } from "../store/useGameStore";
import { COURSES } from "../gameEngine/coursesGeneration";
import { ArrowBigUpDash, Clock, Zap } from "lucide-react";
import DifficultyIndicator from "../components/DifficultyIndicator";

export const Route = createFileRoute("/courses")({
  component: RouteComponent,
});

function RouteComponent() {
  // const { player } = useGameStore();

  return (
    <main className="flex flex-col gap-4 px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{t("courses:courses.courses")}</h2>
      </div>
      <span className="text-text-muted font-semibold uppercase">
        {COURSES.languagesCourses[0].category}
      </span>
      <ul className="flex gap-2 overflow-x-auto py-1">
        {/* TODO: Add requirements section and a feature to not let the player do a course before completing the previous ones on that technology */}
        {/* TODO: Make a good UI/Card component for the Course */}
        {COURSES.languagesCourses.map((course) => {
          return (
            <article
              key={course.id}
              className="border-border text-text bg-background relative flex min-w-48 flex-col justify-between gap-2 rounded-lg border-2 px-4 py-3 font-sans"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-text-muted font-semibold uppercase">
                    {course.tech}
                  </span>
                  <div className="text-warning flex items-center gap-1 text-xs">
                    <Clock className="h-4 w-4" />
                    <p> {course.duration} weeks</p>
                  </div>
                </div>
                <h3 className="text-lg font-semibold">
                  {course.titlePrefix} {course.tech.toLocaleUpperCase()}
                </h3>
              </div>
              <div className="flex items-center gap-1">
                {/* <Flame className="text-warning h-5 w-5" /> */}
                <DifficultyIndicator difficulty={course.difficulty} />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-text-muted text-sm font-semibold uppercase">
                  Project cost
                </span>
                <div className="text-energy-stat flex items-center gap-1 text-sm font-semibold">
                  <Zap className="h-4 w-4" />
                  <span>{course.statImpact.energy}</span>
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
                            <li className="flex items-center gap-1">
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
                className="bg-button text-button-text rounded-sm p-2 font-semibold"
                type="button"
              >
                Buy for ${course.cost}
              </button>
            </article>
          );
        })}
      </ul>
    </main>
  );
}
