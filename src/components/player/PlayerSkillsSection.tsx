import { useState } from "react";
import { useGameStore } from "../../store/useGameStore";
import SkillsCategorySelector from "../SkillsCategorySelector";
import ProgressBarStatSection from "./ProgressBarStatSection";

const PlayerSkillsSection = () => {
  const [shownCategory, setShownCategory] = useState<
    "languages" | "frameworks" | "specializations"
  >("languages");
  const { player } = useGameStore();

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">Skills</h2>
      <SkillsCategorySelector
        shownCategory={shownCategory}
        setShownCategory={setShownCategory}
      />
      {shownCategory === "languages" && (
        <ul className="flex flex-col gap-2 py-2">
          {Object.entries(player.skills.languages).map(([lang, level]) => (
            <li key={lang}>
              <ProgressBarStatSection
                title={`skills.${lang}`}
                border="border-secondary"
                bg="bg-secondary"
                height="h-2"
                current={level}
                max={100}
              />
            </li>
          ))}
        </ul>
      )}
      {shownCategory === "frameworks" && (
        <ul className="flex flex-col gap-2 py-2">
          {Object.entries(player.skills.frameworks).map(([frame, level]) => (
            <li key={frame}>
              <ProgressBarStatSection
                title={`skills.${frame}`}
                border="border-secondary"
                bg="bg-secondary"
                height="h-2"
                current={level}
                max={100}
              />
            </li>
          ))}
        </ul>
      )}
      {shownCategory === "specializations" && (
        <ul className="flex flex-col gap-2 py-2">
          {Object.entries(player.skills.specializations).map(
            ([spec, level]) => (
              <li key={spec}>
                <ProgressBarStatSection
                  title={`skills.${spec}`}
                  border="border-secondary"
                  bg="bg-secondary"
                  height="h-2"
                  current={level}
                  max={100}
                />
              </li>
            ),
          )}
        </ul>
      )}
    </section>
  );
};

export default PlayerSkillsSection;
