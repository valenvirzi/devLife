import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../store/useGameStore";
import { BookSearch, CodeXml, CreditCard, Layers, Tag } from "lucide-react";
import CourseSection from "../components/CourseSection";
import { COURSES, FREE_COURSES } from "../gameEngine/coursesGeneration";
import CurrentCourse from "../components/CurrentCourse";

export const Route = createFileRoute("/courses")({
  component: RouteComponent,
});

function RouteComponent() {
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
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Tag className="h-6 w-6" />
          <h3 className="text-xl font-semibold">{t("courses:courses.free")}</h3>
        </div>
        <div className="pl-2">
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
      </div>
      <hr className="border-border" />
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="h-6 w-6" />
          <h3 className="text-xl font-semibold">{t("courses:courses.paid")}</h3>
        </div>
        <div className="pl-2">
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
