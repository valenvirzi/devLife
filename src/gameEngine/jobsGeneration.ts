import { COMPANIES, type Company } from "../data/companies";
import { JOB_TEMPLATES, type JobTemplate } from "../data/jobs";
import { getRandomElement } from "../utils/getRandomElement";
import {
  roundDownTo2,
  roundUpToNearestMultiple,
} from "../utils/roundAuxFunctions";
import type { Job } from "./interfaces/Job";
import type { Player } from "./interfaces/Player";
import { runModifiers } from "./runSetup";

function getBestFitTemplate(
  player: Player,
  templates: readonly JobTemplate[],
  rng: () => number = Math.random,
): JobTemplate {
  let bestFitTemplate = templates[0];
  let highestScore = -1;
  const SCORE_MODIFIER = 0.2;

  for (const template of templates) {
    let currentScore = 0;
    let maxPossibleScore = 0;

    // Score based on minExperience (guard against 0/0 = NaN for entry-level roles)
    const minExperience = template.baseRequirements.minExperience;
    currentScore +=
      minExperience <= 0
        ? 100
        : Math.min(100, (player.experience / minExperience) * 100);
    maxPossibleScore += 100;

    // Score based on specializations
    for (const specialization in template.baseRequirements.specializations) {
      const requiredSkill =
        template.baseRequirements.specializations[specialization];
      if (requiredSkill <= 0) continue;
      const playerSkill = player.skills.specializations[specialization] || 0;
      currentScore += Math.min(100, (playerSkill / requiredSkill) * 100);
      maxPossibleScore += 100;
    }

    // Score based on programming languages
    for (const language in template.baseRequirements.languages) {
      const requiredSkill = template.baseRequirements.languages[language];
      if (requiredSkill <= 0) continue;
      const playerSkill = player.skills.languages[language] || 0;
      currentScore += Math.min(100, (playerSkill / requiredSkill) * 100);
      maxPossibleScore += 100;
    }

    // Score based on frameworks
    for (const framework in template.baseRequirements.frameworks) {
      const requiredSkill = template.baseRequirements.frameworks[framework];
      if (requiredSkill <= 0) continue;
      const playerSkill = player.skills.frameworks[framework] || 0;
      currentScore += Math.min(100, (playerSkill / requiredSkill) * 100);
      maxPossibleScore += 100;
    }

    const templateScore =
      maxPossibleScore > 0 ? currentScore / maxPossibleScore : 1;
    const finalScore = templateScore + rng() * SCORE_MODIFIER;

    if (finalScore > highestScore) {
      highestScore = finalScore;
      bestFitTemplate = template;
    }
  }

  return bestFitTemplate;
}

type OfferedJobKey = string;

export function getOfferedJobKey(
  templateId: string,
  companyId: string,
): OfferedJobKey {
  return `${templateId}-${companyId}`;
}

export function buildJobFromTemplateAndCompany(
  template: JobTemplate,
  company: Company,
  isRemote: boolean,
): Job {
  const applicantsModifier = isRemote ? 1.2 : 1;
  const otherApplicants =
    template.otherApplicants * company.prestige * applicantsModifier;

  return {
    id: getOfferedJobKey(template.id, company.id),
    title: template.title,
    description: template.description,
    titleKey: template.titleKey,
    descriptionKey: template.descriptionKey,
    titleParams: template.titleParams,
    seniorityLevel: template.seniorityLevel,
    company: company.name,
    salary: roundUpToNearestMultiple(
      template.baseSalary * company.salaryModifier,
      10,
    ),
    salaryModifier: company.salaryModifier,
    duration: template.duration ? template.duration : undefined,
    isRemote,
    isBookmarked: false,
    requirements: template.baseRequirements,
    otherApplicants: Math.floor(otherApplicants),
    statImpact: calculateStatImpact(template, company, isRemote),
    promotions: template.basePromotions,
  };
}

export function generateJobOffers(
  player: Player,
  jobTemplates: readonly JobTemplate[],
  companies: readonly Company[],
  alreadyAvailableJobs: readonly Job[] = [],
  currentJob: Job | null = null,
  rng: () => number = Math.random,
): Job[] {
  if (
    jobTemplates.length === 0 ||
    companies.length === 0 ||
    player.maxJobSearchResults <= 0
  ) {
    return [];
  }

  const offers: Job[] = [];
  const excludedKeys = new Set<OfferedJobKey>();

  for (const job of alreadyAvailableJobs) {
    excludedKeys.add(job.id);
  }
  if (currentJob) {
    excludedKeys.add(currentJob.id);
  }

  const REMOTE_JOB_CHANCE = 0.5;
  const GOOD_FIT_CHANCE = Math.min(1, 0.2 + player.goodFitChance);
  const maxAttempts =
    player.maxJobSearchResults * (3 + alreadyAvailableJobs.length + (currentJob ? 1 : 0));

  let attempts = 0;
  while (offers.length < player.maxJobSearchResults && attempts < maxAttempts) {
    const isRemoteJob = rng() > REMOTE_JOB_CHANCE;
    const template =
      rng() < GOOD_FIT_CHANCE
        ? getBestFitTemplate(player, jobTemplates, rng)
        : getRandomElement(jobTemplates, rng);
    const company = getRandomElement(companies, rng);
    const jobKey = getOfferedJobKey(template.id, company.id);

    if (!excludedKeys.has(jobKey)) {
      offers.push(buildJobFromTemplateAndCompany(template, company, isRemoteJob));
      excludedKeys.add(jobKey);
    }

    attempts++;
  }

  // Deterministic fallback across remaining unseen (template, company) pairs
  // so collisions never return fewer unique offers when valid combinations remain.
  if (offers.length < player.maxJobSearchResults) {
    const remainingPairs: Array<{ template: JobTemplate; company: Company }> = [];
    for (const template of jobTemplates) {
      for (const company of companies) {
        const jobKey = getOfferedJobKey(template.id, company.id);
        if (!excludedKeys.has(jobKey)) {
          remainingPairs.push({ template, company });
        }
      }
    }

    while (
      offers.length < player.maxJobSearchResults &&
      remainingPairs.length > 0
    ) {
      const idx = Math.min(
        remainingPairs.length - 1,
        Math.max(0, Math.floor(rng() * remainingPairs.length)),
      );
      const [{ template, company }] = remainingPairs.splice(idx, 1);
      const isRemoteJob = rng() > REMOTE_JOB_CHANCE;
      const jobKey = getOfferedJobKey(template.id, company.id);
      offers.push(buildJobFromTemplateAndCompany(template, company, isRemoteJob));
      excludedKeys.add(jobKey);
    }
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
      Math.round(
        ((template.baseStatImpact.learningSkills || 0) +
          company.learningSkillsBonus) *
          100,
      ) / 100,
    softSkills: roundDownTo2(
      (template.baseStatImpact.softSkills || 0) * company.statImpactModifier,
    ),
  };
}

export function lookForJobs(
  player: Player,
  alreadyAvailableJobs: readonly Job[] = [],
  currentJob: Job | null = null,
  rng: () => number = Math.random,
  activeModifiers: readonly string[] = [],
): Job[] {
  const penalty = runModifiers(activeModifiers).jobSearchResultsPenalty;
  const searchPlayer =
    penalty > 0
      ? {
          ...player,
          maxJobSearchResults: Math.max(1, player.maxJobSearchResults - penalty),
        }
      : player;
  return generateJobOffers(
    searchPlayer,
    JOB_TEMPLATES,
    COMPANIES,
    alreadyAvailableJobs,
    currentJob,
    rng,
  );
}
