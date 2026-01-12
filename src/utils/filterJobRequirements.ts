import type { Player } from "../gameEngine/interfaces/Player";

export function filterJobRequirements(
  player: Player,
  requiredSkill: [string, number],
): boolean {
  const [skillName, requiredLevel] = requiredSkill;
  const playerSkillLevel =
    player.specializations[skillName] ||
    player.languages[skillName] ||
    player.frameworks[skillName] ||
    0;
  return playerSkillLevel >= requiredLevel;
}
