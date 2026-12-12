import { describe, expect, it } from "vitest";
import { createInitialRunState } from "./initialRun";
import type { Job } from "./interfaces/Job";
import {
  acceptJobOffer,
  applyToJobOffer,
  calculateJobApplicationOdds,
  declineJobOffer,
} from "./jobApplications";

function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: "front_end_dev_jr-startup_base",
    title: "Front-End Developer",
    description: "Front-End Developer",
    seniorityLevel: "Junior",
    company: "EchoTech",
    salary: 240,
    salaryModifier: 0.8,
    isRemote: false,
    isBookmarked: false,
    requirements: {
      minExperience: 26,
      minProgrammingSkills: 25,
      specializations: { frontEnd: 30 },
      languages: { html: 30, css: 30, javaScript: 30 },
      frameworks: { react: 30 },
    },
    otherApplicants: 1000,
    statImpact: { focus: 10, energy: 10, learningSkills: 4, softSkills: 0 },
    promotions: ["front_end_dev_mid"],
    ...overrides,
  };
}

describe("calculateJobApplicationOdds", () => {
  it("computes Skill Match % and Estimated Hire Chance % factoring in requirements, experience, softSkills, and otherApplicants", () => {
    const run = createInitialRunState();
    const job = makeJob();

    const underqualified = calculateJobApplicationOdds(run.player, job);

    // Qualified player with matching skills and experience
    const qualifiedPlayer = {
      ...run.player,
      experience: 30,
      programmingSkills: 30,
      softSkills: 10,
      skills: {
        specializations: { ...run.player.skills.specializations, frontEnd: 35 },
        languages: {
          ...run.player.skills.languages,
          html: 35,
          css: 35,
          javaScript: 35,
        },
        frameworks: { ...run.player.skills.frameworks, react: 35 },
      },
    };
    const qualified = calculateJobApplicationOdds(qualifiedPlayer, job);

    expect(qualified.skillMatchPercent).toBe(100);
    expect(underqualified.skillMatchPercent).toBeLessThan(50);
    expect(qualified.hireChancePercent).toBeGreaterThan(
      underqualified.hireChancePercent,
    );

    // Higher softSkills strictly increases hire chance
    const highSoftSkills = calculateJobApplicationOdds(
      { ...qualifiedPlayer, softSkills: 70 },
      job,
    );
    expect(highSoftSkills.hireChancePercent).toBeGreaterThan(
      qualified.hireChancePercent,
    );

    // More competing applicants strictly reduces hire chance
    const crowdedJob = makeJob({ otherApplicants: 50000 });
    const quietJob = makeJob({ otherApplicants: 20 });
    expect(
      calculateJobApplicationOdds(qualifiedPlayer, quietJob).hireChancePercent,
    ).toBeGreaterThan(
      calculateJobApplicationOdds(qualifiedPlayer, crowdedJob).hireChancePercent,
    );
  });

  it("identifies the player's biggest gap accurately", () => {
    const run = createInitialRunState();
    run.player.experience = 26;
    run.player.programmingSkills = 25;
    run.player.skills.specializations.frontEnd = 30;
    run.player.skills.languages.html = 30;
    run.player.skills.languages.css = 30;
    run.player.skills.languages.javaScript = 30;
    run.player.skills.frameworks.react = 5; // Biggest gap: 5 / 30

    const odds = calculateJobApplicationOdds(run.player, makeJob());
    expect(odds.biggestGap).toEqual({
      kind: "skill",
      skillKey: "react",
      current: 5,
      required: 30,
    });
  });
});

describe("applyToJobOffer, acceptJobOffer, and declineJobOffer", () => {
  it("applies a -5 Focus penalty clamped at 0 on rejection, reports biggest gap, and blocks re-applying to the same offer", () => {
    const run = createInitialRunState();
    run.player.currentFocus = 3; // Clamps to 0 instead of -2
    const job = makeJob();
    run.availableJobs = [job];

    const rejected = applyToJobOffer(run, job.id, () => 0.99);
    expect(rejected.ok).toBe(true);
    if (!rejected.ok || rejected.accepted) return;

    expect(rejected.state.player.currentFocus).toBe(0);
    expect(rejected.focusPenalty).toBe(3);
    expect(rejected.biggestGap.kind).toBe("experience");
    expect(rejected.state.availableJobs[0].applicationStatus).toBe("rejected");
    expect(rejected.state.currentJob).toBeNull();

    // Second attempt on the same offer is blocked
    const secondAttempt = applyToJobOffer(rejected.state, job.id, () => 0);
    expect(secondAttempt.ok).toBe(false);
    if (!secondAttempt.ok) {
      expect(secondAttempt.error).toBe("alreadyApplied");
    }
  });

  it("marks an accepted offer as offered without overwriting currentJob until acceptJobOffer confirms, then resets per-job state and preserves experience", () => {
    const run = createInitialRunState();
    run.player.experience = 42;
    run.player.currentJobTenure = 10;
    run.currentJobMissedTasks = 2;
    run.currentJobCompletedTasks = 5;
    run.promotionCooldownWeeks = 3;
    run.currentJob = makeJob({ id: "old-job", company: "OldCo" });

    const newOffer = makeJob({ id: "front_end_dev_jr-startup_base" });
    run.availableJobs = [newOffer];

    const applied = applyToJobOffer(run, newOffer.id, () => 0);
    expect(applied.ok).toBe(true);
    if (!applied.ok || !applied.accepted) return;

    // Does NOT overwrite currentJob until player confirms in modal
    expect(applied.state.currentJob?.id).toBe("old-job");
    expect(applied.state.availableJobs[0].applicationStatus).toBe("offered");

    const accepted = acceptJobOffer(applied.state, newOffer.id, () => 0.1);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;

    expect(accepted.state.currentJob?.id).toBe(newOffer.id);
    expect(accepted.state.availableJobs).toHaveLength(0);
    expect(accepted.state.currentJobTask).not.toBeNull();
    expect(accepted.state.player.experience).toBe(42); // Preserved
    expect(accepted.state.player.currentJobTenure).toBe(0);
    expect(accepted.state.currentJobMissedTasks).toBe(0);
    expect(accepted.state.currentJobCompletedTasks).toBe(0);
    expect(accepted.state.promotionCooldownWeeks).toBe(0);
  });

  it("marks a declined offer as declined without Focus loss and prevents re-application", () => {
    const run = createInitialRunState();
    const offer = makeJob();
    run.availableJobs = [offer];

    const applied = applyToJobOffer(run, offer.id, () => 0);
    expect(applied.ok).toBe(true);
    if (!applied.ok || !applied.accepted) return;

    const declined = declineJobOffer(applied.state, offer.id);
    expect(declined.ok).toBe(true);
    if (!declined.ok) return;

    expect(declined.state.player.currentFocus).toBe(run.player.currentFocus);
    expect(declined.state.availableJobs[0].applicationStatus).toBe("declined");
    expect(declined.state.currentJob).toBeNull();

    const retry = applyToJobOffer(declined.state, offer.id, () => 0);
    expect(retry.ok).toBe(false);
    if (!retry.ok) {
      expect(retry.error).toBe("alreadyApplied");
    }
  });
});
