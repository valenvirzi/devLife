import CourseCard from "./CourseCard";
import type { Course } from "../../gameEngine/interfaces/Course";

const CourseSection = ({
  techList,
}: {
  techList: Record<string, Course[]>;
}) => {
  return (
    <section className="flex flex-col gap-2 py-2">
      {Object.entries(techList).map(([tech, courses]) => {
        return (
          <section key={tech} className="flex flex-col gap-2 py-2">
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
