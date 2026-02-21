import type { Course } from "./interfaces/Course";
import type { Player } from "./interfaces/Player";

function increasePlayerSkills(
  player: Player,
  skillImpact: Course["skillImpact"],
): Player["skills"] {
  const updatedSkills: Player["skills"] = {
    languages: { ...player.skills.languages },
    frameworks: { ...player.skills.frameworks },
    specializations: { ...player.skills.specializations },
  };

  const categories = ["languages", "frameworks", "specializations"] as const;
  for (const category of categories) {
    const impacts = skillImpact[category];
    if (!impacts) continue;
    for (const tech in impacts) {
      const current = updatedSkills[category][tech] ?? 0;
      updatedSkills[category][tech] = current + impacts[tech];
    }
  }

  return updatedSkills;
}

export { increasePlayerSkills };
