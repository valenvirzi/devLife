const calculateUpdatedMainStat = (
  mainStat: number,
  cost = 0,
  recovery = 0,
): number => {
  return mainStat - cost + recovery;
}; // This function will be used before updating the player's stats in order to check if the action that would lead to the update can be performed or not. Otherwise the update would happen regardless if the player's current stats are sufficient or not.

// TODO: Simplify these two functions into one by just giving the stat to update instead of the player object.
const updatedPlayerMainStat = (
  currentMainStat: number,
  maxMainStat: number,
  cost = 0,
  recovery = 0,
): number => {
  if (cost === 0 && recovery === 0) return currentMainStat;
  if (cost < 0) cost = 0;
  if (recovery < 0) recovery = 0;
  const updatedMainStat = Math.max(
    Math.min(
      calculateUpdatedMainStat(currentMainStat, cost, recovery),
      maxMainStat,
    ),
    0,
  );
  return updatedMainStat;
};

const clampStatValue = (value: number, maxValue: number): number => {
  return Math.max(0, Math.min(value, maxValue));
};

export { calculateUpdatedMainStat, updatedPlayerMainStat, clampStatValue };
