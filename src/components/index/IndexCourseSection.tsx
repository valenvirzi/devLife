import { Link } from "@tanstack/react-router";
import { useGameStore } from "../../store/useGameStore";
import { useTranslation } from "react-i18next";
import CurrentCourseSection from "../courses/CurrentCourseSection";

const IndexCourseSection = () => {
  const { t } = useTranslation();
  const { currentCourse } = useGameStore();
  return (
    <div className="flex flex-col items-stretch gap-2">
      {currentCourse ? (
        <CurrentCourseSection />
      ) : (
        <div className="flex flex-col items-center gap-4">
          <p className="text-text-muted text-sm">
            {t("courses:courses.currentlyNotEnrolled")}.
          </p>
          <Link
            to="/courses"
            className={`bg-button text-button-text flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded p-2 text-sm font-bold transition-all hover:brightness-110 active:scale-95`}
          >
            {t("courses:courses.browseCourses")}
          </Link>
        </div>
      )}
    </div>
  );
};

export default IndexCourseSection;
