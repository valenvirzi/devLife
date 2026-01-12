import type { Job } from "../gameEngine/interfaces/Job";
import type { Player } from "../gameEngine/interfaces/Player";
import { filterJobRequirements } from "./filterJobRequirements";

interface ProcessedRequirement {
  name: string;
  level: number;
  isMet: boolean;
}

export function getSortedJobRequirements(
  player: Player,
  requirements: Job["requirements"],
): ProcessedRequirement[] {
  // Merge all requirement categories into one array of entries
  const allEntries = [
    ...Object.entries(requirements.languages || {}),
    ...Object.entries(requirements.frameworks || {}),
    ...Object.entries(requirements.specializations || {}),
  ];

  return (
    allEntries
      .filter(([, level]) => level > 0)
      .map(([key, level]) => ({
        name: key,
        level: level,
        isMet: filterJobRequirements(player, [key, level]),
      }))

      // Put "Met" (true) before "Unmet" (false)
      .sort((a, b) => {
        if (a.isMet === b.isMet) return 0; // If equal don't change order
        return a.isMet ? -1 : 1;
      })
  );
}
