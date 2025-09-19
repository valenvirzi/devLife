import type { CompanyModifier } from "../data/companies";
import type { JobTemplate } from "../data/jobs";
import { getRandomElement } from "../utils/getRandomElement";
import type { Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";

function getBestFitTemplate(
  player: Player,
  templates: JobTemplate[]
): JobTemplate {
  let bestFitTemplate = templates[0];
  let highestScore = -1;

  for (const template of templates) {
    let currentScore = 0;
    let maxPossibleScore = 0;

    // Score based on minExperience
    currentScore += Math.min(
      100,
      (player.experience / template.baseRequirements.minExperience) * 100
    );
    maxPossibleScore += 100;

    // Score based on specializations
    for (const specialization in template.baseRequirements.specializations) {
      const requiredSkill =
        template.baseRequirements.specializations[specialization];
      const playerSkill = player.specializations[specialization] || 0;
      currentScore += Math.min(100, (playerSkill / requiredSkill) * 100);
      maxPossibleScore += 100;
    }

    // Score based on programming languages
    for (const language in template.baseRequirements.languages) {
      const requiredSkill = template.baseRequirements.languages[language];
      const playerSkill = player.languages[language] || 0;
      currentScore += Math.min(100, (playerSkill / requiredSkill) * 100);
      maxPossibleScore += 100;
    }

    // Score based on frameworks
    for (const framework in template.baseRequirements.frameworks) {
      const requiredSkill = template.baseRequirements.frameworks[framework];
      const playerSkill = player.frameworks[framework] || 0;
      currentScore += Math.min(100, (playerSkill / requiredSkill) * 100);
      maxPossibleScore += 100;
    }

    // Calculation of the average score of the template
    const templateScore = currentScore / maxPossibleScore;

    // Addition of a small random element to the score to prevent the same offer from coming up multiple times
    const finalScore = templateScore + Math.random() * 0.2;

    // if the final score is higher than the previously obtained high score, replace the high score with the new one, and replace the best fit template with the one that got the highest score so far.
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
  companyId: string
): OfferedJobKey {
  return `${templateId}-${companyId}`;
}

export function generateJobOffers(
  player: Player,
  jobTemplates: JobTemplate[],
  companyModifiers: CompanyModifier[],
  numberOfOffers: number // TODO: Later the player will be able to affect this number with upgrades.
): Job[] {
  const offers: Job[] = [];
  const offeredJobsThisBatch = new Set<OfferedJobKey>();

  // Loop to generate the required number of unique offers
  let attempts = 0;
  while (offers.length < numberOfOffers && attempts < numberOfOffers * 2) {
    // numberOfOffers * 2 is the limit of attempts to generate a new (unique) job offer, set in order to not loop for ever
    let template;

    // Based on a random number (that has a 50% chance of landing) get either a good fit job offer for a player OR a random one. TODO: Later the player will be able to affect this number with upgrades.
    if (Math.random() < 0.5) {
      template = getBestFitTemplate(player, jobTemplates);
    } else {
      template = getRandomElement(jobTemplates);
    }

    const company = getRandomElement(companyModifiers);
    const jobKey = getOfferedJobKey(template.id, company.id);

    // Check if the job has already been offered
    if (!offeredJobsThisBatch.has(jobKey)) {
      // Creation of the new Job object dynamically based on template and company
      const newJob: Job = {
        // TODO: Terminar
      };
    }
  }

  return offers;
}
