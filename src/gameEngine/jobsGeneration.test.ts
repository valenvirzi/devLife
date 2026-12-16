import { describe, expect, it } from "vitest";
import { COMPANIES } from "../data/companies";
import { JOB_TEMPLATES } from "../data/jobs";
import { advanceWeek } from "./advanceWeek";
import { sortJobs } from "./filterAndSortJobs";
import { createInitialPlayer, createInitialRunState } from "./initialRun";
import type { Job } from "./interfaces/Job";
import type { Task } from "./interfaces/Task";
import {
  buildJobFromTemplateAndCompany,
  generateJobOffers,
} from "./jobsGeneration";
import { calculateTaskRewardBreakdown } from "./jobEngine";

function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: "front_end_dev_intern-startup_base",
    title: "Front-End Developer",
    description: "Front-End Developer",
    seniorityLevel: "Intern",
    company: "EchoTech",
    salary: 0,
    salaryModifier: 0.8,
    duration: 13,
    isRemote: false,
    isBookmarked: false,
    requirements: { minExperience: 0 },
    otherApplicants: 6000,
    statImpact: { focus: 2, energy: 2, learningSkills: 7, softSkills: 0 },
    promotions: ["front_end_dev_trainee"],
    ...overrides,
  };
}

describe("generateJobOffers", () => {
  it("makes the Intern a solvent, low-competition learning path", () => {
    const internTemplate = JOB_TEMPLATES.find(
      (template) => template.id === "front_end_dev_intern",
    )!;
    const traineeTemplate = JOB_TEMPLATES.find(
      (template) => template.id === "front_end_dev_trainee",
    )!;
    const intern = buildJobFromTemplateAndCompany(
      internTemplate,
      COMPANIES.find((company) => company.id === "startup_health")!,
      false,
    );
    const trainee = buildJobFromTemplateAndCompany(
      traineeTemplate,
      COMPANIES.find((company) => company.id === "startup_health")!,
      false,
    );

    expect(intern.salary).toBeGreaterThanOrEqual(40);
    expect(intern.otherApplicants ?? 0).toBeLessThan(
      trainee.otherApplicants ?? 0,
    );
    expect(intern.statImpact.learningSkills ?? 0).toBeGreaterThan(
      trainee.statImpact.learningSkills ?? 0,
    );

    const task: Task = {
      name: "Test task",
      duration: 1,
      requiredProgress: 1,
      currentProgress: 1,
      costPerProgress: 1,
      rewardExp: 100,
      difficulty: 1,
    };
    expect(calculateTaskRewardBreakdown(intern, task).totalXp).toBeGreaterThan(
      calculateTaskRewardBreakdown(trainee, task).totalXp,
    );

    let state = createInitialRunState({ startImmediately: true });
    state.currentJob = intern;
    state.currentJobTask = { ...task, requiredProgress: 1, currentProgress: 1 };
    for (let week = 0; week < 13; week += 1) {
      state = advanceWeek(state, () => 0.5, { randomEventsDeck: [] }).state;
      expect(state.player.money).toBeGreaterThanOrEqual(0);
    }
    expect(state.player.money).toBeGreaterThan(250);
  });

  it("selects entry-level templates cleanly for a rookie with 0 experience instead of producing NaN scores", () => {
    const rookie = createInitialPlayer("Rookie");
    rookie.experience = 0;
    rookie.goodFitChance = 1; // Always pick best-fit template
    rookie.maxJobSearchResults = 1;

    // Only provide an intern (minExperience: 0) and a lead (minExperience: 365)
    const internTemplate = JOB_TEMPLATES.find(
      (t) => t.id === "front_end_dev_intern",
    )!;
    const leadTemplate = JOB_TEMPLATES.find(
      (t) => t.id === "front_end_dev_lead",
    )!;

    // Order lead first so if intern produces NaN, lead would wrongly win
    const offers = generateJobOffers(
      rookie,
      [leadTemplate, internTemplate],
      [COMPANIES[0]],
      [],
      null,
      () => 0,
    );

    expect(offers).toHaveLength(1);
    expect(offers[0].seniorityLevel).toBe("intern");
  });

  it("guarantees unique job offers that never duplicate already-available offers or the player's current job", () => {
    const player = createInitialPlayer("Dev");
    player.maxJobSearchResults = 3;
    player.goodFitChance = 0;

    const twoTemplates = JOB_TEMPLATES.slice(0, 2);
    const twoCompanies = COMPANIES.slice(0, 2); // 4 total unique combinations

    const currentJob = makeJob({
      id: `${twoTemplates[0].id}-${twoCompanies[0].id}`,
      company: twoCompanies[0].name,
    });
    const existingOffer = makeJob({
      id: `${twoTemplates[0].id}-${twoCompanies[1].id}`,
      company: twoCompanies[1].name,
    });

    // Constant rng () => 0 would always pick template[0] & company[0] if no collision fallback existed
    const offers = generateJobOffers(
      player,
      twoTemplates,
      twoCompanies,
      [existingOffer],
      currentJob,
      () => 0,
    );

    // Only 2 unique combinations remain out of 4
    expect(offers).toHaveLength(2);
    const ids = offers.map((j) => j.id);
    expect(new Set(ids).size).toBe(2);
    expect(ids).not.toContain(currentJob.id);
    expect(ids).not.toContain(existingOffer.id);
  });
});

describe("sortJobs", () => {
  it("sorts by xpBonus using statImpact.learningSkills instead of requirements.minExperience", () => {
    const highExpLowBonus = makeJob({
      id: "senior-1",
      requirements: { minExperience: 261 },
      statImpact: { focus: 20, energy: 20, learningSkills: 1 },
    });
    const lowExpHighBonus = makeJob({
      id: "intern-1",
      requirements: { minExperience: 0 },
      statImpact: { focus: 2, energy: 2, learningSkills: 7.2 },
    });
    const midExpMidBonus = makeJob({
      id: "jr-1",
      requirements: { minExperience: 26 },
      statImpact: { focus: 10, energy: 10, learningSkills: 3.5 },
    });

    const sortedDesc = sortJobs(
      [highExpLowBonus, lowExpHighBonus, midExpMidBonus],
      "xpBonus",
      "desc",
    );
    expect(sortedDesc.map((j) => j.id)).toEqual([
      "intern-1",
      "jr-1",
      "senior-1",
    ]);

    const sortedAsc = sortJobs(
      [highExpLowBonus, lowExpHighBonus, midExpMidBonus],
      "xpBonus",
      "asc",
    );
    expect(sortedAsc.map((j) => j.id)).toEqual([
      "senior-1",
      "jr-1",
      "intern-1",
    ]);
  });
});
