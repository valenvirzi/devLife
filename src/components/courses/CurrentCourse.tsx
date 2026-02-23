import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { ArrowBigUpDash } from "lucide-react";
import DifficultyIndicator from "./DifficultyIndicator";
import CourseFinalProject from "./CourseFinalProject";

const CurrentCourse = () => {
  const { t } = useTranslation();
  const { currentCourse } = useGameStore();
  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">
            {t(`courses:courses.${currentCourse?.titlePrefix}`)}{" "}
            {t(`skills.${currentCourse?.tech}`)}
          </h3>
          <span className={`text-text-muted font-medium`}>
            {t(`skills.${currentCourse?.tech}`)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <DifficultyIndicator difficulty={currentCourse?.difficulty ?? 1} />
          <span className={`text-text-muted text-sm font-medium`}>
            {currentCourse?.duration ?? 0} {t("common.weeksLeft")}
          </span>
        </div>
      </div>
      <CourseFinalProject />
      <div className="flex flex-col gap-1">
        <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
          {t("common.rewards")}
        </span>
        <ul className="flex flex-col gap-1">
          {(() => {
            const skills =
              currentCourse?.skillImpact[
                currentCourse.category as keyof typeof currentCourse.skillImpact
              ];
            return skills
              ? Object.entries(skills).map(([tech, impact]) => {
                  return (
                    <li
                      key={`${tech}-${impact}`}
                      className="flex items-center gap-1 font-semibold"
                    >
                      <ArrowBigUpDash className="text-xp h-5 w-5" />
                      <span>
                        {tech.toUpperCase()}: +{impact}
                      </span>
                    </li>
                  );
                })
              : "No skills";
          })()}
          <li className="flex items-center gap-1">
            <ArrowBigUpDash className="text-xp h-5 w-5" />
            <span className="font-semibold">
              XP: +{currentCourse?.rewardExp}
            </span>
          </li>
          <li className="flex items-center gap-1">
            <ArrowBigUpDash className="text-xp h-5 w-5" />
            <span className="text-base font-semibold">
              {t("stats.learning")}: +1
            </span>
          </li>
        </ul>
      </div>
    </section>
  );
};

export default CurrentCourse;
