import { describe, expect, it } from "vitest";
import { JOB_TEMPLATES } from "../data/jobs";
import { COMPANIES } from "../data/companies";
import { buildJobFromTemplateAndCompany } from "./jobsGeneration";
import { createInitialRunState } from "./initialRun";
import { recommendCourses } from "./courseRecommendations";

function createStateWithJob(templateId: string) {
  const state = createInitialRunState({
    playerName: "Tester",
    careerGoalId: "climb_to_lead",
    startImmediately: true,
  });
  const template = JOB_TEMPLATES.find((t) => t.id === templateId)!;
  const company = COMPANIES[0];
  const job = buildJobFromTemplateAndCompany(template, company, false);
  return {
    ...state,
    currentJob: job,
  };
}

describe("recommendCourses", () => {
  it("returns empty array when unemployed and goal has no skill targets", () => {
    const state = createInitialRunState({
      playerName: "Tester",
      careerGoalId: "climb_to_lead",
      startImmediately: true,
    });
    expect(recommendCourses(state)).toEqual([]);
  });

  it("recommends courses closing the biggest gaps for next promotion", () => {
    const state = createStateWithJob("front_end_dev_jr");
    // Next promotion is front_end_dev_mid (needs frontEnd: 60, html: 60, css: 59, js: 57, ts: 57, react: 56...)
    // Player starts at 10 in all skills, money 250 (cannot afford $500 paid tier 1 -> recommends free)
    const recs = recommendCourses(state, 3);
    expect(recs).toHaveLength(3);
    expect(recs[0].reason).toBe("promotion");
    expect(recs[0].tech).toBe("frontEnd");
    expect(recs[0].tier).toBe(1);
    expect(recs[0].course.cost).toBe(0);
    expect(recs[0].gap).toBe(50);
  });

  it("recommends paid course when player can afford it", () => {
    const base = createStateWithJob("front_end_dev_jr");
    const state = {
      ...base,
      player: {
        ...base.player,
        money: 1000,
      },
    };
    const recs = recommendCourses(state, 1);
    expect(recs).toHaveLength(1);
    expect(recs[0].course.cost).toBe(500);
    expect(recs[0].courseId).toBe("frontEnd-1-paid");
  });

  it("advances to tier 2 when tier 1 is completed and skips currently enrolled course", () => {
    const base = createStateWithJob("front_end_dev_jr");
    const state = {
      ...base,
      player: {
        ...base.player,
        money: 1000,
        completedCoursesIds: ["frontEnd-1-free", "frontEnd-1-paid"],
      },
    };
    const recs = recommendCourses(state, 1);
    expect(recs).toHaveLength(1);
    expect(recs[0].tech).toBe("frontEnd");
    expect(recs[0].tier).toBe(2);
    expect(recs[0].courseId).toBe("frontEnd-2-paid");
  });

  it("recommends frontEnd and backEnd for full_stack_polyglot goal even when unemployed", () => {
    const state = createInitialRunState({
      playerName: "Tester",
      careerGoalId: "full_stack_polyglot",
      startImmediately: true,
    });
    const recs = recommendCourses(state, 3);
    expect(recs).toHaveLength(2);
    expect(recs.map((r) => r.tech).sort()).toEqual(["backEnd", "frontEnd"]);
    expect(recs.every((r) => r.reason === "goal")).toBe(true);
    expect(recs.every((r) => r.gap === 85)).toBe(true);
  });

  it("prioritizes the skill with the largest remaining gap", () => {
    const base = createInitialRunState({
      playerName: "Tester",
      careerGoalId: "full_stack_polyglot",
      startImmediately: true,
    });
    const state = {
      ...base,
      player: {
        ...base.player,
        skills: {
          ...base.player.skills,
          specializations: {
            ...base.player.skills.specializations,
            frontEnd: 80,
            backEnd: 20,
          },
        },
      },
    };
    const recs = recommendCourses(state, 2);
    expect(recs[0].tech).toBe("backEnd");
    expect(recs[0].gap).toBe(75);
    expect(recs[1].tech).toBe("frontEnd");
    expect(recs[1].gap).toBe(15);
  });

  it("respects maxRecommendations = 0", () => {
    const state = createStateWithJob("front_end_dev_jr");
    expect(recommendCourses(state, 0)).toEqual([]);
  });
});
