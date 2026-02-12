import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../store/useGameStore";
import { BookSearch, CodeXml, CreditCard, Layers, Tag } from "lucide-react";
import CourseSection from "../components/CourseSection";
import { COURSES, FREE_COURSES } from "../gameEngine/coursesGeneration";
import CurrentCourse from "../components/CurrentCourse";
import { useState } from "react";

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
      <div className="bg-muted border-text-muted relative flex w-full rounded-lg border p-1">
        <div
          className={`bg-primary absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-md transition-all duration-200 ease-in-out ${
            shownCategory === "paid" ? "left-[calc(50%+2px)]" : "left-1"
          }`}
        />
        <button
          type="button"
          className={`relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 transition-colors duration-200 ${
            shownCategory === "free"
              ? "text-button-text"
              : "text-text-muted hover:text-text"
          }`}
          onClick={() => setShownCategory("free")}
        >
          <Tag className="h-5 w-5" />
          <span className="font-semibold">{t("courses:courses.free")}</span>
        </button>
        <button
          type="button"
          className={`relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 transition-colors duration-200 ${
            shownCategory === "paid"
              ? "text-button-text"
              : "text-text-muted hover:text-text"
          }`}
          onClick={() => setShownCategory("paid")}
        >
          <CreditCard className="h-5 w-5" />
          <span className="font-semibold">{t("courses:courses.paid")}</span>
        </button>
      </div>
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
