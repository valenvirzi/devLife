import { roundUpToNearestMultiple } from "../utils/roundAuxFunctions";

const BASE_XP = 100;
const EXPONENT = 1.3; // Steepness of XP curve

/** First level-up costs extra so it lands in Weeks 2–4 (GDD target), not Week 0. */
const FIRST_LEVEL_XP = 185;

export const getXpForNextLevel = (currentLevel: number): number => {
  if (currentLevel <= 1) return FIRST_LEVEL_XP;
  return roundUpToNearestMultiple(
    Math.floor(BASE_XP * Math.pow(currentLevel, EXPONENT)),
    10,
  );
};
