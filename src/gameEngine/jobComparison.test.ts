import { describe, expect, it } from "vitest";
import type { Job } from "./interfaces/Job";
import { compareJobOffer, resolveCourseTrackForGap } from "./jobComparison";

function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: "job-1",
    title: "Front-End Developer",
    description: "Build user interfaces",
    company: "Acme Corp",
    salary: 500,
    salaryModifier: 1,
    isRemote: true,
    seniorityLevel: "jr",
    otherApplicants: 25,
    statImpact: {
      focus: 10,
      energy: 20,
      learningSkills: 10,
      softSkills: 2,
    },
    requirements: {
      minExperience: 0,
      specializations: { frontEnd: 10 },
      languages: { javascript: 10 },
      frameworks: { react: 10 },
    },
    ...overrides,
  };
}

describe("compareJobOffer", () => {
  it("returns null when the player has no current job", () => {
    const offer = makeJob({ id: "offer-1", salary: 700 });
    expect(compareJobOffer(offer, null)).toBeNull();
  });

  it("returns null when comparing a job against itself", () => {
    const job = makeJob({ id: "same-job" });
    expect(compareJobOffer(job, job)).toBeNull();
  });

  it("computes positive and negative deltas accurately", () => {
    const current = makeJob({
      id: "current",
      salary: 500,
      statImpact: { focus: 10, energy: 20, learningSkills: 10, softSkills: 2 },
    });
    const offer = makeJob({
      id: "offer",
      salary: 620,
      statImpact: { focus: 16, energy: 15, learningSkills: 25, softSkills: 0 },
    });

    expect(compareJobOffer(offer, current)).toEqual({
      salaryDelta: 120,
      focusStressDelta: 6,
      energyCostDelta: -5,
      xpBonusDelta: 15,
      softSkillsDelta: -2,
    });
  });

  it("handles undefined optional stat impacts as zero", () => {
    const current = makeJob({
      id: "current",
      salary: 400,
      statImpact: { focus: 8, energy: 18 },
    });
    const offer = makeJob({
      id: "offer",
      salary: 350,
      statImpact: { focus: 5, energy: 18, learningSkills: 15 },
    });

    expect(compareJobOffer(offer, current)).toEqual({
      salaryDelta: -50,
      focusStressDelta: -3,
      energyCostDelta: 0,
      xpBonusDelta: 15,
      softSkillsDelta: 0,
    });
  });

  it("rounds decimal xpBonus and softSkills deltas to avoid floating-point artifacts", () => {
    const current = makeJob({
      id: "current",
      statImpact: { focus: 5, energy: 5, learningSkills: 4.8, softSkills: 0.1 },
    });
    const offer = makeJob({
      id: "offer",
      statImpact: { focus: 5, energy: 5, learningSkills: 7.2, softSkills: 0.3 },
    });

    const result = compareJobOffer(offer, current);
    expect(result?.xpBonusDelta).toBe(2.4);
    expect(result?.softSkillsDelta).toBe(0.2);
  });
});

describe("resolveCourseTrackForGap", () => {
  it("maps specialization skill gaps to the specializations family", () => {
    expect(
      resolveCourseTrackForGap({
        kind: "skill",
        skillKey: "frontEnd",
        current: 5,
        required: 20,
      }),
    ).toEqual({ family: "specializations", tech: "frontEnd" });
  });

  it("maps language skill gaps to the languages family", () => {
    expect(
      resolveCourseTrackForGap({
        kind: "skill",
        skillKey: "python",
        current: 10,
        required: 25,
      }),
    ).toEqual({ family: "languages", tech: "python" });
  });

  it("maps framework skill gaps to the frameworks family", () => {
    expect(
      resolveCourseTrackForGap({
        kind: "skill",
        skillKey: "react",
        current: 0,
        required: 15,
      }),
    ).toEqual({ family: "frameworks", tech: "react" });
  });

  it("falls back to all families for unknown skill keys", () => {
    expect(
      resolveCourseTrackForGap({
        kind: "skill",
        skillKey: "unknownSkill",
        current: 0,
        required: 10,
      }),
    ).toEqual({ family: "all" });
  });

  it("maps programmingSkills gap to all families", () => {
    expect(
      resolveCourseTrackForGap({
        kind: "programmingSkills",
        current: 2,
        required: 5,
      }),
    ).toEqual({ family: "all" });
  });

  it("returns null for experience, competition, and softSkills gaps", () => {
    expect(
      resolveCourseTrackForGap({
        kind: "experience",
        current: 4,
        required: 26,
      }),
    ).toBeNull();

    expect(
      resolveCourseTrackForGap({
        kind: "competition",
        current: 600,
        required: 0,
      }),
    ).toBeNull();

    expect(
      resolveCourseTrackForGap({
        kind: "softSkills",
        current: 10,
        required: 50,
      }),
    ).toBeNull();
  });
});
