import { COMPANIES, type Company } from "../data/companies";
import { JOB_TEMPLATES, type JobTemplate } from "../data/jobs";
import { getRandomElement } from "../utils/getRandomElement";
import {
  roundDownTo2,
  roundUpToNearestMultiple,
} from "../utils/roundAuxFunctions";
import type { Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";

// TODO: Review this code and look for optimizations

// TODO: Add some randomness to the required skills of the jobs
function getBestFitTemplate(
  player: Player,
  templates: JobTemplate[],
): JobTemplate {
  let bestFitTemplate = templates[0];
  let highestScore = -1;
  const SCORE_MODIFIER = 0.2; // This modifier applies to the final score so that the best fits are not always the same every time.

  for (const template of templates) {
    let currentScore = 0;
    let maxPossibleScore = 0;

    // Score based on minExperience
    currentScore += Math.min(
      100,
      (player.experience / template.baseRequirements.minExperience) * 100,
    );
    maxPossibleScore += 100;

    // Score based on specializations
    for (const specialization in template.baseRequirements.specializations) {
      const requiredSkill =
        template.baseRequirements.specializations[specialization];
      const playerSkill = player.skills.specializations[specialization] || 0;
      currentScore += Math.min(100, (playerSkill / requiredSkill) * 100);
      maxPossibleScore += 100;
    }

    // Score based on programming languages
    for (const language in template.baseRequirements.languages) {
      const requiredSkill = template.baseRequirements.languages[language];
      const playerSkill = player.skills.languages[language] || 0;
      currentScore += Math.min(100, (playerSkill / requiredSkill) * 100);
      maxPossibleScore += 100;
    }

    // Score based on frameworks
    for (const framework in template.baseRequirements.frameworks) {
      const requiredSkill = template.baseRequirements.frameworks[framework];
      const playerSkill = player.skills.frameworks[framework] || 0;
      currentScore += Math.min(100, (playerSkill / requiredSkill) * 100);
      maxPossibleScore += 100;
    }

    // Calculation of the average score of the template
    const templateScore = currentScore / maxPossibleScore;

    // Addition of a small random element to the score to prevent the same offer from coming up multiple times
    const finalScore = templateScore + Math.random() * SCORE_MODIFIER;

    // If the final score is higher than the previously obtained high score, replace the high score with the new one, and replace the best fit template with the one that got the highest score so far.
    if (finalScore > highestScore) {
      highestScore = finalScore;
      bestFitTemplate = template;
    }
  }

  return bestFitTemplate;
}

// Type to store the combination of template and company
type OfferedJobKey = string;

// Function to generate the key from the IDs
function getOfferedJobKey(
  templateId: string,
  companyId: string,
): OfferedJobKey {
  return `${templateId}-${companyId}`;
}

export function generateJobOffers(
  player: Player,
  jobTemplates: JobTemplate[],
  companies: Company[],
  alreadyAvailableJobs: Job[] = [],
): Job[] {
  const offers: Job[] = [];
  const offeredJobsThisBatch = new Set<OfferedJobKey>();

  // Create a set of already-available job keys for quick lookup
  const alreadyAvailableKeys = new Set(
    alreadyAvailableJobs.map((job) =>
      getOfferedJobKey(
        job.id.split("-")[0], // Extract template ID
        job.id.split("-")[1], // Extract company ID
      ),
    ),
  );

  // TODO: Later the player will be able to affect this number with upgrades.
  const REMOTE_JOB_CHANCE = 0.5;
  // TODO: Later the player will be able to affect this number with upgrades.
  const GOOD_FIT_CHANCE = 0.2 + player.goodFitChance; // Chance to get a job offer that is a good fit for the player's skills versus a random job offer.
  // Loop to generate the required number of unique offers
  // Scale attempts based on how many jobs are already available
  const maxAttempts =
    player.maxJobSearchResults * (3 + alreadyAvailableJobs.length);
  let attempts = 0;
  while (offers.length < player.maxJobSearchResults && attempts < maxAttempts) {
    // numberOfOffers * 2 is the limit of attempts to generate a new (unique) job offer, set in order to not loop for ever
    let template;

    const isRemoteJob = Math.random() > REMOTE_JOB_CHANCE; // TODO: Later the player will be able to affect this number with upgrades.

    if (Math.random() < GOOD_FIT_CHANCE) {
      template = getBestFitTemplate(player, jobTemplates);
    } else {
      template = getRandomElement(jobTemplates);
    }

    const company = getRandomElement(companies);
    const jobKey = getOfferedJobKey(template.id, company.id);

    const applicantsModifier = isRemoteJob ? 1.2 : 1;
    const otherApplicants =
      template.otherApplicants * company.prestige * applicantsModifier;

    // Check if the job has already been offered in this batch or is currently available
    if (
      !offeredJobsThisBatch.has(jobKey) &&
      !alreadyAvailableKeys.has(jobKey)
    ) {
      // Creation of the new Job object dynamically based on template and company
      const newJob: Job = {
        id: `${template.id}-${company.id}`,
        title: template.title,
        description: template.description,
        seniorityLevel: template.seniorityLevel,
        company: company.name,
        salary: roundUpToNearestMultiple(
          template.baseSalary * company.salaryModifier,
          10,
        ),
        salaryModifier: company.salaryModifier,
        duration: template.duration ? template.duration : undefined,
        isRemote: isRemoteJob,
        isBookmarked: false,
        requirements: template.baseRequirements,
        otherApplicants: Math.floor(otherApplicants),
        statImpact: calculateStatImpact(template, company, isRemoteJob),
        promotions: template.basePromotions,
      };

      offers.push(newJob);
      offeredJobsThisBatch.add(jobKey);
    }

    attempts++;
  }

  return offers;
}

export function calculateStatImpact(
  template: JobTemplate,
  company: Company,
  isRemote: boolean,
) {
  const REMOTE_JOB_ENERGY_MODIFIER = 0.8;

  let energyImpact =
    template.baseStatImpact.energy * company.statImpactModifier;
  if (isRemote) {
    energyImpact *= REMOTE_JOB_ENERGY_MODIFIER;
  }

  return {
    focus: Math.round(
      template.baseStatImpact.focus * company.statImpactModifier,
    ),
    energy: Math.round(energyImpact),
    learningSkills:
      (template.baseStatImpact.learningSkills || 0) +
      company.learningSkillsBonus,
    softSkills: roundDownTo2(
      (template.baseStatImpact.softSkills || 0) * company.statImpactModifier,
    ),
  };
}

export function lookForJobs(
  player: Player,
  alreadyAvailableJobs: Job[] = [],
): Job[] {
  const newJobs = generateJobOffers(
    player,
    JOB_TEMPLATES,
    COMPANIES,
    alreadyAvailableJobs,
  );
  return newJobs;
}
