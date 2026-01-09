import type { Player } from "../gameEngine/interfaces/Player";

const calculateUpdatedStat = (
  player: Player,
  cost = 0,
  recovery = 0,
): number => {
  return player.currentEnergy - cost + recovery;
}; // This function will be used before updating the player's stats in order to check if the action that would lead to the update can be performed or not. Otherwise the update would happen regardless if the player's current stats are sufficient or not.

const updatedPlayerEnergy = (
  player: Player,
  cost = 0,
  recovery = 0,
): number => {
  if (cost === 0 && recovery === 0) return player.currentEnergy;
  if (cost < 0) cost = 0;
  if (recovery < 0) recovery = 0;
  const updatedEnergy = Math.max(
    Math.min(calculateUpdatedStat(player, cost, recovery), player.energyMax),
    0,
  );
  return updatedEnergy;
};

const updatedPlayerMental = (
  player: Player,
  cost = 0,
  recovery = 0,
): number => {
  if (cost === 0 && recovery === 0) return player.currentMental;
  if (cost < 0) cost = 0;
  if (recovery < 0) recovery = 0;
  const updatedMental = Math.max(
    Math.min(calculateUpdatedStat(player, cost, recovery), player.mentalMax),
    0,
  );
  return updatedMental;
};

export { calculateUpdatedStat, updatedPlayerEnergy, updatedPlayerMental };
