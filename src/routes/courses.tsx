import { createFileRoute } from "@tanstack/react-router";
import { t } from "i18next";
// import { useGameStore } from "../store/useGameStore";
import { COURSES } from "../gameEngine/coursesGeneration";
import CourseCard from "../components/CourseCard";

export const Route = createFileRoute("/courses")({
  component: RouteComponent,
});

function RouteComponent() {
  // const { player } = useGameStore();

  return (
    <main className="flex flex-col gap-4 px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{t("courses:courses.courses")}</h2>
      </div>
      <section className="flex flex-col gap-4">
        <h3 className="text-text-muted text-lg font-semibold uppercase">
          {t("courses:courses.languages")}
        </h3>
        {/* TODO: Add requirements section and a feature to not let the player do a course before completing the previous ones on that technology */}
        {/* TODO: Make a good UI/Card component for the Course */}
        {Object.entries(COURSES.languagesCourses).map(([tech, courses]) => {
          return (
            <section key={tech} className="flex flex-col gap-2">
              <h4 className="text-text-muted font-semibold uppercase">
                {tech}
              </h4>
              <ul className="flex items-stretch gap-2 overflow-x-auto">
                {courses.map((course) => {
                  return <CourseCard key={course.id} {...course} />;
                })}
              </ul>
            </section>
          );
        })}
      </section>
    </main>
  );
}
