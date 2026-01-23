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

export function sortJobs(
  jobs: Job[],
  sortBy: string,
  sortOrder: "asc" | "desc" = "desc",
): Job[] {
  if (sortBy === "none") return jobs;

  return [...jobs].sort((a, b) => {
    let comparator = 0;

    switch (sortBy) {
      case "salary":
        comparator = a.salary - b.salary;
        break;
      case "mentalImpact":
        comparator = a.statImpact.mental - b.statImpact.mental;
        break;
      case "energyImpact":
        comparator = a.statImpact.energy - b.statImpact.energy;
        break;
      case "xpBonus":
        comparator =
          a.requirements.minExperience - b.requirements.minExperience;
        break;
      case "applicants":
        comparator = a.otherApplicants - b.otherApplicants;
        break;
      default:
        return 0;
    }

    return sortOrder === "asc" ? comparator : -comparator;
  });
}

export function getUniqueValues(
  jobs: Job[],
  key: "title" | "seniorityLevel",
): string[] {
  return [...new Set(jobs.map((job) => job[key]))].sort();
}
