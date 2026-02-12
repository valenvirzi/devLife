import { useTranslation } from "react-i18next";
import { ChevronRight, type LucideIcon } from "lucide-react";
import CourseCard from "./CourseCard";
import { useState } from "react";
import type { Course } from "../../gameEngine/interfaces/Course";

const CourseSection = ({
  title,
  icon: Icon,
  techList,
}: {
  title: string;
  icon: LucideIcon;
  techList: Record<string, Course[]>;
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const handleToggleOpen = () => {
    setIsOpen(!isOpen);
  };
  return (
    <section className="flex flex-col gap-2">
      <button
        onClick={handleToggleOpen}
        className={`flex cursor-pointer items-center ${isOpen ? "text-accent" : "text-text"}`}
      >
        <div className="flex items-center gap-2">
          <Icon className="h-6 w-6" />
          <h3 className="text-lg font-semibold">
            {t(`courses:courses.${title.toLowerCase()}`)}
          </h3>
        </div>
        <ChevronRight
          className={`text-accent h-6 w-6 transition-all ease-in-out ${isOpen ? "rotate-90" : ""}`}
        />
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? "max-h-[3000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        {Object.entries(techList).map(([tech, courses]) => {
          return (
            <section key={tech} className="flex flex-col gap-2 py-2">
              <h4 className="text-text-muted font-semibold uppercase">
                {tech}
              </h4>
              <ul className="flex items-stretch gap-2 overflow-x-auto">
                {courses.map((course) => {
                  return <CourseCard key={course.id} {...course} />;
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
};

export default CourseSection;
