import type { Player } from "./interfaces/Player";

export function filterJobRequirements(
  player: Player,
  requiredSkill: [string, number],
): boolean {
  const [skillName, requiredLevel] = requiredSkill;
  const playerSkillLevel =
    player.skills.specializations[skillName] ||
    player.skills.languages[skillName] ||
    player.skills.frameworks[skillName] ||
    0;
  return playerSkillLevel >= requiredLevel;
}
