import type { Player } from "./interfaces/Player";
import { getXpForNextLevel } from "./xpFormulas";

const addExpToPlayer = (player: Player, expToAdd = 0): Partial<Player> => {
  if (expToAdd <= 0) {
    return {
      level: player.level,
      currentXp: player.currentXp,
      pendingUpgrades: player.pendingUpgrades,
    };
  }
  let totalExp = player.currentXp + expToAdd;
  let playerLevel = player.level;
  let xpForNextLevel = getXpForNextLevel(player.level);
  while (totalExp >= xpForNextLevel) {
    totalExp -= xpForNextLevel;
    playerLevel += 1;
    xpForNextLevel = getXpForNextLevel(playerLevel);
  }
  const levelsGained = playerLevel - player.level;
  return {
    level: playerLevel,
    currentXp: totalExp,
    pendingUpgrades: player.pendingUpgrades + levelsGained,
  };
};

export { addExpToPlayer };
