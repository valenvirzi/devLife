import type { Job } from "./interfaces/Job";

export function filterJobs(
  jobs: Job[],
  roleFilter: string,
  seniorityFilter: string,
  remoteFilter: boolean | null,
): Job[] {
  return jobs.filter((job) => {
    if (roleFilter && job.title !== roleFilter) return false;
    if (seniorityFilter && job.seniorityLevel !== seniorityFilter) return false;
    if (remoteFilter !== null && job.isRemote !== remoteFilter) return false;
    return true;
  });
}

export function sortJobs(jobs: Job[], sortBy: string): Job[] {
  if (sortBy === "none") return jobs;

  return [...jobs].sort((a, b) => {
    switch (sortBy) {
      case "salary":
        return b.salary - a.salary;
      case "mentalImpact":
        return b.statImpact.mental - a.statImpact.mental;
      case "energyImpact":
        return b.statImpact.energy - a.statImpact.energy;
      case "xpBonus":
        return b.requirements.minExperience - a.requirements.minExperience;
      case "applicants":
        return a.otherApplicants - b.otherApplicants; // fewer applicants = better
      default:
        return 0;
    }
  });
}

export function getUniqueValues(
  jobs: Job[],
  key: "title" | "seniorityLevel",
): string[] {
  return [...new Set(jobs.map((job) => job[key]))].sort();
}
