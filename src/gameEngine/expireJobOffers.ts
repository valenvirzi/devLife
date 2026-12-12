import type { Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";

export function expireJobOffers(
  player: Player,
  availableJobs: Job[],
  rng: () => number = Math.random,
): Job[] {
  const bookmarkedJobs = availableJobs.filter((job) => job.isBookmarked);
  const nonBookmarkedJobs = availableJobs.filter((job) => !job.isBookmarked);

  const updatedBookmarkedJobs = bookmarkedJobs.filter(() => {
    const KEEP_JOB_CHANCE =
      0.8 + Math.max(Math.min(player.jobExpirationReductionFactor, 0.2), 0);
    return rng() < KEEP_JOB_CHANCE;
  });

  const updatedNonBookmarkedJobs = nonBookmarkedJobs.filter(() => {
    const KEEP_JOB_CHANCE = 0.8;
    return rng() < KEEP_JOB_CHANCE;
  });

  return [...updatedBookmarkedJobs, ...updatedNonBookmarkedJobs];
}
