import { createFileRoute } from "@tanstack/react-router";
import { t } from "i18next";
// import { useGameStore } from "../store/useGameStore";
import { COURSES } from "../gameEngine/coursesGeneration";
import { Flag } from "lucide-react";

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
              className="border-border text-text bg-background relative max-w-md rounded-lg border-2 p-4 font-sans"
            >
              <div>
                <span className="text-text-muted font-semibold uppercase">
                  {course.tech}
                </span>
              </div>
              <h3 className="text-md font-semibold">
                {course.titlePrefix} {course.tech.toLocaleUpperCase()}
              </h3>
              <div className="flex items-center gap-2">
                Difficulty:
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: course.difficulty }, (_, i) => (
                    <Flag key={i} className="h-4 w-4" />
                  ))}
                </div>
              </div>
              <p>Cost: ${course.cost}</p>
              <p>Duration: {course.duration} weeks</p>
              <p>Energy Impact: {course.statImpact.energy}</p>
              <p>
                Skill Impact:{" "}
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
