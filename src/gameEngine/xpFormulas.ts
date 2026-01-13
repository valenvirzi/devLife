import { roundUpToNearestMultiple } from "../utils/roundAuxFunctions";

const BASE_XP = 100;
const EXPONENT = 1.3; // Steepness of XP curve

export const getXpForNextLevel = (currentLevel: number): number => {
  return roundUpToNearestMultiple(
    Math.floor(BASE_XP * Math.pow(currentLevel, EXPONENT)),
    10,
  );
};
