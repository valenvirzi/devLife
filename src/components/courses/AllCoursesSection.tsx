import { useState } from "react";
import type { Course } from "../../gameEngine/interfaces/Course";
import SkillsCategorySelector from "../SkillsCategorySelector";
import CourseSection from "./CourseSection";

const AllCoursesSection = ({
  coursesList,
}: {
  coursesList: Record<string, Record<string, Course[]>>;
}) => {
  const [shownCategory, setShownCategory] = useState<
    "languages" | "frameworks" | "specializations"
  >("languages");
  return (
    <div>
      <SkillsCategorySelector
        shownCategory={shownCategory}
        setShownCategory={setShownCategory}
      />
      {shownCategory === "languages" && (
        <CourseSection techList={coursesList.languagesCourses} />
      )}
      {shownCategory === "frameworks" && (
        <CourseSection techList={coursesList.frameworksCourses} />
      )}
      {shownCategory === "specializations" && (
        <CourseSection techList={coursesList.specializationsCourses} />
      )}
    </div>
  );
};

export default AllCoursesSection;
