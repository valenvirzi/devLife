import CourseCard from "./CourseCard";
import type { Course } from "../../gameEngine/interfaces/Course";
// import { useTranslation } from "react-i18next";

const CourseSection = ({
  techList,
}: {
  techList: Record<string, Course[]>;
}) => {
  // const { t } = useTranslation();
  return (
    <section className="flex flex-col gap-2">
      {Object.entries(techList).map(([tech, courses]) => {
        return (
          <section key={tech} className="flex flex-col gap-2 py-2">
            {/* <h4 className="text-text-muted font-semibold">
              {t(`skills.${tech}`)}
            </h4> */}
            <ul className="flex items-stretch gap-2 overflow-x-auto py-2">
              {courses.map((course) => {
                return <CourseCard key={course.id} {...course} />;
              })}
            </ul>
          </section>
        );
      })}
    </section>
  );
};

export default CourseSection;
