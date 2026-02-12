import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../store/useGameStore";
import { BookSearch, CodeXml, Layers } from "lucide-react";
import CourseSection from "../components/courses/CourseSection";
import { COURSES, FREE_COURSES } from "../gameEngine/coursesGeneration";
import CurrentCourse from "../components/courses/CurrentCourse";
import { useState } from "react";
import CoursesCategorySelector from "../components/courses/CoursesCategorySelector";

export const Route = createFileRoute("/courses")({
  component: RouteComponent,
});

function RouteComponent() {
  const [shownCategory, setShownCategory] = useState<"free" | "paid">("free");

  const { t } = useTranslation();
  const { currentCourse } = useGameStore();

  return (
    <main className="flex flex-col gap-3 px-5 py-4">
      {currentCourse ? (
        <>
          <div className="flex flex-col gap-2">
            <h2 className="text-xl font-bold">
              {t("courses:courses.currentCourse")}
            </h2>
            <CurrentCourse />
          </div>
          <hr className="border-border" />
        </>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{t("courses:courses.courses")}</h2>
      </div>
      <CoursesCategorySelector
        shownCategory={shownCategory}
        setShownCategory={setShownCategory}
      />
      <div className="relative">
        <div
          className={`flex flex-col gap-2 pl-2 transition-opacity duration-200 ${shownCategory === "free" ? "relative opacity-100" : "pointer-events-none absolute inset-0 opacity-0"}`}
        >
          <CourseSection
            title="languages"
            icon={CodeXml}
            techList={FREE_COURSES.languagesCourses}
          />
          <CourseSection
            title="frameworks"
            icon={Layers}
            techList={FREE_COURSES.frameworksCourses}
          />
          <CourseSection
            title="specializations"
            icon={BookSearch}
            techList={FREE_COURSES.specializationsCourses}
          />
        </div>
        <div
          className={`flex flex-col gap-2 pl-2 transition-opacity duration-200 ${shownCategory === "paid" ? "relative opacity-100" : "pointer-events-none absolute inset-0 opacity-0"}`}
        >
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
      </div>
    </main>
  );
}
