import { Link } from "@tanstack/react-router";
import { useGameStore } from "../../store/useGameStore";
import CurrentCourse from "../courses/CurrentCourse";
import { useTranslation } from "react-i18next";

const IndexCourseSection = () => {
  const { t } = useTranslation();
  const { currentCourse } = useGameStore();
  return (
    <div className="flex flex-col items-stretch gap-2">
      {currentCourse ? (
        <div>
          <h3 className="text-text-muted font-medium tracking-wider uppercase">
            {t("courses:courses.currentCourse")}
          </h3>
          <CurrentCourse />
        </div>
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
