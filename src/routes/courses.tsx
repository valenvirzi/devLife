import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { CourseSkillCategory } from "../gameEngine/courseRecommendations";
import CourseTrackView from "../components/courses/CourseTrackView";
import CurrentCourseSection from "../components/courses/CurrentCourseSection";

type CoursesFamilySearch = "all" | CourseSkillCategory;

export interface CoursesSearchParams {
  family?: CoursesFamilySearch;
  tech?: string;
}

const VALID_FAMILIES: readonly CoursesFamilySearch[] = [
  "all",
  "specializations",
  "languages",
  "frameworks",
];

export const Route = createFileRoute("/courses")({
  validateSearch: (search: Record<string, unknown>): CoursesSearchParams => {
    const rawFamily =
      typeof search.family === "string" ? search.family : undefined;
    const family = VALID_FAMILIES.includes(rawFamily as CoursesFamilySearch)
      ? (rawFamily as CoursesFamilySearch)
      : undefined;
    const tech =
      typeof search.tech === "string" && search.tech.trim().length > 0
        ? search.tech.trim()
        : undefined;
    return { family, tech };
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  const { family, tech } = Route.useSearch();

  return (
    <main className="flex flex-col gap-4 px-5 py-4">
      <CurrentCourseSection />
      <hr className="border-border" />
      <h2 className="text-xl font-bold">{t("courses:courses.courses")}</h2>
      <CourseTrackView initialFamily={family} initialTech={tech} />
    </main>
  );
}
