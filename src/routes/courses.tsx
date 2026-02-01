import { createFileRoute } from "@tanstack/react-router";
import { t } from "i18next";
// import { useGameStore } from "../store/useGameStore";
import { BookSearch, CodeXml, Layers } from "lucide-react";
import CourseSection from "../components/CourseSection";
import { COURSES } from "../gameEngine/coursesGeneration";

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
      <div>
        <CourseSection
          title="languages"
          icon={CodeXml}
          techList={COURSES.languagesCourses}
        />
        <CourseSection
          title="frameworks"
          icon={Layers}
          techList={COURSES.frameworksCourses}
        />
        <CourseSection
          title="specializations"
          icon={BookSearch}
          techList={COURSES.specializationsCourses}
        />
      </div>
    </main>
  );
}
