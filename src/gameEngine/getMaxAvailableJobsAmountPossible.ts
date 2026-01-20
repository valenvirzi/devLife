import { COMPANIES } from "../data/companies";
import { JOB_TEMPLATES } from "../data/jobs";

export function getMaxAvailableJobsAmountPossible(): number {
  return JOB_TEMPLATES.length * COMPANIES.length;
}
