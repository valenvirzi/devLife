import type { Player } from "../gameEngine/interfaces/Player";
import { getXpForNextLevel } from "./xpFormulas";

const addExpToPlayer = (player: Player, expToAdd = 0): Partial<Player> => {
  if (expToAdd <= 0)
    return { level: player.level, currentXp: player.currentXp };
  let totalExp = player.currentXp + expToAdd;
  let playerLevel = player.level;
  let xpForNextLevel = getXpForNextLevel(player.level);
  while (totalExp >= xpForNextLevel) {
    totalExp -= xpForNextLevel;
    playerLevel += 1;
    xpForNextLevel = getXpForNextLevel(playerLevel); // Update for next level
  }
  return {
    level: playerLevel,
    currentXp: totalExp,
  };
};

export { addExpToPlayer };
