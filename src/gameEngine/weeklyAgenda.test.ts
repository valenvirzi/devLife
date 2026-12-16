import { describe, expect, it } from "vitest";
import { createInitialRunState, type CareerRunState } from "./initialRun";
import type { Course } from "./interfaces/Course";
import type { FinalProject } from "./interfaces/FinalProject";
import type { Job } from "./interfaces/Job";
import type { Task } from "./interfaces/Task";
import { buildWeeklyAgenda } from "./weeklyAgenda";

function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: "front_end_dev_jr-legacy_base",
    title: "Front-End Developer",
    description: "Front-End Developer",
    seniorityLevel: "Junior",
    company: "Capital Trust Co.",
    salary: 390,
    salaryModifier: 1.3,
    isRemote: false,
    isBookmarked: false,
    requirements: {
      minExperience: 100,
      minProgrammingSkills: 50,
      specializations: { frontEnd: 60 },
      languages: { html: 60, css: 59, javaScript: 57, typeScript: 57 },
      frameworks: { react: 56, tailwind: 54, nextJS: 54 },
    },
    otherApplicants: 600,
    statImpact: { focus: 15, energy: 15, learningSkills: 10, softSkills: 4 },
    promotions: ["front_end_dev_mid"],
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    name: "Patch Security Flaw",
    duration: 3,
    requiredProgress: 75,
    currentProgress: 0,
    costPerProgress: 15,
    rewardExp: 100,
    difficulty: 1,
    ...overrides,
  };
}

function makeCourse(overrides: Partial<Course> = {}): Course {
  return {
    id: "course",
    titlePrefix: "x",
    category: "languages",
    tech: "javaScript",
    cost: 0,
    duration: 4,
    difficulty: 1,
    statImpact: { energy: 10 },
    skillImpact: {},
    rewardExp: 50,
    ...overrides,
  };
}

function makeProject(overrides: Partial<FinalProject> = {}): FinalProject {
  return {
    id: "fp",
    title: "Portfolio",
    description: "d",
    requiredProgress: 100,
    currentProgress: 40,
    difficulty: 1,
    ...overrides,
  };
}

/** An active, employed run with nothing that needs attention. */
function makeQuietRun(): CareerRunState {
  const run = createInitialRunState();
  run.runStatus = "active";
  run.currentJob = makeJob();
  run.currentJobTask = null;
  run.player.currentFocus = 80;
  run.player.money = 500;
  return run;
}

function makePromotionReadyRun(): CareerRunState {
  const run = makeQuietRun();
  run.player.experience = 160;
  run.player.currentJobTenure = 30;
  run.player.programmingSkills = 55;
  run.player.softSkills = 20;
  run.player.skills.specializations.frontEnd = 65;
  run.player.skills.languages = {
    ...run.player.skills.languages,
    html: 65,
    css: 65,
    javaScript: 65,
    typeScript: 65,
  };
  run.player.skills.frameworks = {
    ...run.player.skills.frameworks,
    react: 65,
    tailwind: 65,
    nextJS: 65,
  };
  run.currentJobCompletedTasks = 5;
  run.currentJobMissedTasks = 0;
  return run;
}

const types = (run: CareerRunState) => buildWeeklyAgenda(run).map((i) => i.type);

describe("buildWeeklyAgenda", () => {
  it("is empty when all caught up", () => {
    expect(buildWeeklyAgenda(makeQuietRun())).toEqual([]);
  });

  it("is empty when no run is active", () => {
    const run = makePromotionReadyRun();
    run.runStatus = "failed";
    expect(buildWeeklyAgenda(run)).toEqual([]);
  });

  it("is pure: it does not mutate its input and is deterministic", () => {
    const run = makePromotionReadyRun();
    run.currentJobTask = makeTask();
    run.player.pendingUpgrades = 1;
    const before = JSON.stringify(run);
    const first = buildWeeklyAgenda(run);
    expect(buildWeeklyAgenda(run)).toEqual(first);
    expect(JSON.stringify(run)).toBe(before);
  });

  it("lists an open Job Task with Work, Crunch and Focus", () => {
    const run = makeQuietRun();
    run.currentJobTask = makeTask({ duration: 3, currentProgress: 15 });
    const [item] = buildWeeklyAgenda(run);
    expect(item).toMatchObject({
      type: "jobTask",
      name: "Patch Security Flaw",
      weeksLeft: 3,
      progress: 15,
      required: 75,
      percent: 20,
      complete: false,
    });
    if (item.type !== "jobTask") return;
    expect(item.sessionsLeft).toBeGreaterThan(0);
    expect(item.actions.map((a) => a.kind)).toEqual(["work", "crunch", "focus"]);
    expect(item.actions.every((a) => a.enabled)).toBe(true);
  });

  it("disables work actions when Energy is short, keeping the item", () => {
    const run = makeQuietRun();
    run.currentJobTask = makeTask();
    run.player.currentEnergy = 0;
    const [item] = buildWeeklyAgenda(run);
    expect(item.actions.every((a) => !a.enabled)).toBe(true);
  });

  it("offers Claim for a completed task", () => {
    const run = makeQuietRun();
    run.currentJobTask = makeTask({ currentProgress: 75 });
    const [item] = buildWeeklyAgenda(run);
    expect(item.type).toBe("jobTask");
    expect(item.actions).toEqual([{ kind: "claim", enabled: true }]);
  });

  it("lists the course Final Project with its deadline", () => {
    const run = makeQuietRun();
    run.currentCourse = makeCourse({ duration: 4 });
    run.currentCourseFinalProject = makeProject();
    const [item] = buildWeeklyAgenda(run);
    expect(item).toMatchObject({
      type: "finalProject",
      name: "Portfolio",
      weeksLeft: 4,
      percent: 40,
    });
    expect(item.actions.map((a) => a.kind)).toEqual(["work", "crunch", "focus"]);
  });

  it("lists a pending upgrade with Draft", () => {
    const run = makeQuietRun();
    run.player.pendingUpgrades = 2;
    expect(buildWeeklyAgenda(run)).toEqual([
      {
        type: "pendingUpgrade",
        id: "pendingUpgrade",
        count: 2,
        actions: [{ kind: "draft", enabled: true }],
      },
    ]);
  });

  it("lists a ready promotion with Request, and hides it on cooldown", () => {
    const run = makePromotionReadyRun();
    const [item] = buildWeeklyAgenda(run);
    expect(item.type).toBe("promotionReady");
    expect(item.actions).toEqual([{ kind: "request", enabled: true }]);

    expect(types({ ...run, promotionCooldownWeeks: 3 })).toEqual([]);
  });

  it("lists job search with Search, then Browse when searches run out", () => {
    const run = makeQuietRun();
    run.currentJob = null;
    run.currentJobSearchTries = 0;
    run.player.maxJobSearchTries = 3;
    const [search] = buildWeeklyAgenda(run);
    expect(search).toMatchObject({ type: "jobSearch", searchesLeft: 3 });
    expect(search.actions).toEqual([{ kind: "search", enabled: true }]);

    run.currentJobSearchTries = 3;
    run.availableJobs = [makeJob()];
    const [browse] = buildWeeklyAgenda(run);
    expect(browse).toMatchObject({ type: "jobSearch", searchesLeft: 0 });
    expect(browse.actions).toEqual([{ kind: "browse", enabled: true }]);

    run.availableJobs = [];
    expect(buildWeeklyAgenda(run)[0].actions).toEqual([]);
  });

  it("lists burnout and debt warnings with the run-ending limit", () => {
    const run = makeQuietRun();
    run.player.currentFocus = 0;
    run.consecutiveZeroFocusWeeks = 1;
    run.player.money = -20;
    run.consecutiveDebtWeeks = 2;
    const items = buildWeeklyAgenda(run);
    expect(items).toMatchObject([
      { type: "warning", id: "burnout", weeks: 1, limit: 2 },
      { type: "warning", id: "debt", weeks: 2, limit: 3 },
    ]);
  });

  it("ranks warnings, urgent deadlines, claims, upgrade, promotion, deadlines, search", () => {
    const run = makePromotionReadyRun();
    run.player.pendingUpgrades = 1;
    run.player.money = -5;
    run.currentJobTask = makeTask({ duration: 1 });
    run.currentCourse = makeCourse({ duration: 5 });
    run.currentCourseFinalProject = makeProject();
    expect(types(run)).toEqual([
      "warning",
      "jobTask", // urgent: 1 week left
      "pendingUpgrade",
      "promotionReady",
      "finalProject", // later deadline
    ]);

    run.currentJobTask = makeTask({ currentProgress: 75, duration: 3 });
    expect(types(run).slice(0, 2)).toEqual(["warning", "jobTask"]);
    expect(types(run)).toContain("finalProject");

    run.currentJob = null;
    expect(types(run).at(-1)).toBe("jobSearch");
  });

  it("orders deadlines by fewest weeks left", () => {
    const run = makeQuietRun();
    run.currentJobTask = makeTask({ duration: 4 });
    run.currentCourse = makeCourse({ duration: 2 });
    run.currentCourseFinalProject = makeProject();
    expect(types(run)).toEqual(["finalProject", "jobTask"]);
    run.currentCourse = makeCourse({ duration: 6 });
    expect(types(run)).toEqual(["jobTask", "finalProject"]);
  });
});
