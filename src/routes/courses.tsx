import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { COURSES, FREE_COURSES } from "../gameEngine/coursesGeneration";
import { useState } from "react";
import CoursesCategorySelector from "../components/courses/CoursesCategorySelector";
import AllCoursesSection from "../components/courses/AllCoursesSection";
import CurrentCourseSection from "../components/courses/CurrentCourseSection";

export const Route = createFileRoute("/courses")({
  component: RouteComponent,
});

function RouteComponent() {
  const [shownCategory, setShownCategory] = useState<"free" | "paid">("free");

  const { t } = useTranslation();

  return (
    <main className="flex flex-col gap-3 px-5 py-4">
      <CurrentCourseSection />
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{t("courses:courses.courses")}</h2>
      </div>
      <CoursesCategorySelector
        shownCategory={shownCategory}
        setShownCategory={setShownCategory}
      />
      <div>
        {shownCategory === "free" ? (
          <AllCoursesSection coursesList={FREE_COURSES} />
        ) : (
          <AllCoursesSection coursesList={COURSES} />
        )}
      </div>
    </main>
  );
}
