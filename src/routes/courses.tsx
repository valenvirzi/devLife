import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import CourseTrackView from "../components/courses/CourseTrackView";
import CurrentCourseSection from "../components/courses/CurrentCourseSection";

export const Route = createFileRoute("/courses")({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();

  return (
    <main className="flex flex-col gap-4 px-5 py-4">
      <CurrentCourseSection />
      <hr className="border-border" />
      <h2 className="text-xl font-bold">{t("courses:courses.courses")}</h2>
      <CourseTrackView />
    </main>
  );
}
