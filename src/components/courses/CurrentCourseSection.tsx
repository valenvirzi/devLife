import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import CurrentCourse from "./CurrentCourse";
import DropCourseBtn from "./DropCourseBtn";

const CurrentCourseSection = () => {
  const { t } = useTranslation();
  const { currentCourse } = useGameStore();

  if (!currentCourse)
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-bold">
          {t("courses:courses.currentCourse")}
        </h1>
        <p className="text-text-muted text-center text-sm text-pretty">
          {t("courses:courses.currentlyNotEnrolled")}
        </p>
      </div>
    );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">
          {t("courses:courses.currentCourse")}
        </h1>
        <DropCourseBtn />
      </div>
      <CurrentCourse />
    </div>
  );
};

export default CurrentCourseSection;
