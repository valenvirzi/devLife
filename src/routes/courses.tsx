import { createFileRoute } from "@tanstack/react-router";
import { t } from "i18next";
// import { useGameStore } from "../store/useGameStore";
import { COURSES } from "../gameEngine/coursesGeneration";
import { Clock, Flame } from "lucide-react";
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
      <ul className="flex gap-2 overflow-x-auto">
        {/* TODO: Make a good UI/Card component for the Course */}
        {COURSES.languagesCourses.map((course) => {
          return (
            <article
              key={course.id}
              className="border-border text-text bg-background relative flex min-w-48 flex-col gap-2 rounded-lg border-2 p-4 font-sans"
            >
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
              <div className="flex items-center gap-1">
                <Flame className="text-warning h-5 w-5" />
                <DifficultyIndicator difficulty={course.difficulty} />
              </div>

              <p>Cost: ${course.cost}</p>
              <p>Energy Impact: {course.statImpact.energy}</p>
              <p>
                Skill Impact:
                {(() => {
                  const skills =
                    course.skillImpact[
                      course.category as keyof typeof course.skillImpact
                    ];
                  return skills
                    ? Object.entries(skills)
                        .map(([tech, impact]) => `${tech}: +${impact}`)
                        .join(", ")
                    : "No skills";
                })()}
              </p>
            </article>
          );
        })}
      </ul>
    </main>
  );
}
