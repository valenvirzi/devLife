import { describe, expect, it } from "vitest";
import { advanceWeek } from "./advanceWeek";
import { COURSE_EXPIRY_FOCUS_PENALTY } from "./courseEngine";
import { createInitialRunState, type CareerRunState } from "./initialRun";
import type { Course } from "./interfaces/Course";
import type { FinalProject } from "./interfaces/FinalProject";
import type { Job } from "./interfaces/Job";
import type { Task } from "./interfaces/Task";
import { MISSED_TASK_FOCUS_PENALTY } from "./jobEngine";
import { projectNextWeek } from "./projectNextWeek";

const fixedRng = () => 0.99;

function makeJob(
  overrides: Partial<Job> & { focusStress?: number } = {},
): Job {
  const { focusStress = 10, statImpact, ...rest } = overrides;
  return {
    id: "job-1",
    title: "Junior Dev",
    company: "Acme",
    description: "Build things",
    seniorityLevel: "Junior",
    salary: 200,
    salaryModifier: 1,
    otherApplicants: 0,
    isRemote: true,
    requirements: {
      minExperience: 0,
      minProgrammingSkills: 10,
      languages: {},
      frameworks: {},
      specializations: {},
    },
    statImpact: {
      energy: 0,
      learningSkills: 1,
      softSkills: 1,
      focus: focusStress,
      ...statImpact,
    },
    ...rest,
  };
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    name: "Fix bug",
    difficulty: 1,
    duration: 2,
    requiredProgress: 100,
    currentProgress: 20,
    costPerProgress: 10,
    rewardExp: 50,
    ...overrides,
  };
}

function makeCourse(overrides: Partial<Course> = {}): Course {
  return {
    id: "course-1",
    titlePrefix: "JS 101",
    cost: 0,
    duration: 2,
    difficulty: 1,
    category: "languages",
    tech: "javascript",
    statImpact: { energy: 15 },
    skillImpact: { languages: { javascript: 10 } },
    rewardExp: 50,
    ...overrides,
  };
}

function makeFinalProject(overrides: Partial<FinalProject> = {}): FinalProject {
  return {
    id: "fp-1",
    title: "JS App",
    description: "Build an app",
    difficulty: 1,
    requiredProgress: 100,
    currentProgress: 30,
    ...overrides,
  };
}

function assertMatchesAdvanceWeek(state: CareerRunState) {
  const forecast = projectNextWeek(state);
  const { state: next, recap } = advanceWeek(state, fixedRng, {
    randomEventsDeck: [],
  });

  expect(forecast.nextWeek).toBe(recap.week);
  expect(forecast.projectedMoney).toBe(next.player.money);
  expect(forecast.netCashChange).toBe(recap.netCashChange);
  expect(forecast.salary).toBe(recap.salary);
  expect(forecast.baseExpenses).toBe(recap.baseExpenses);
  expect(forecast.weeklyUpkeep).toBe(recap.weeklyUpkeep);
  expect(forecast.totalExpenses).toBe(recap.totalExpenses);
  expect(forecast.projectedEnergy).toBe(next.player.currentEnergy);
  expect(forecast.energyDelta).toBe(recap.energyDelta);
  expect(forecast.projectedFocus).toBe(next.player.currentFocus);
  expect(forecast.focusDelta).toBe(recap.focusDelta);
  expect(forecast.jobFocusStress).toBe(recap.jobFocusStress);
  expect(forecast.nextConsecutiveZeroFocusWeeks).toBe(
    next.consecutiveZeroFocusWeeks,
  );
  expect(forecast.nextConsecutiveDebtWeeks).toBe(next.consecutiveDebtWeeks);

  return { forecast, next, recap };
}

describe("projectNextWeek", () => {
  it("matches advanceWeek on a standard unemployed week", () => {
    const base = createInitialRunState({ playerName: "Dev", careerGoalId: "climb_to_lead" });
    const state: CareerRunState = {
      ...base,
      player: {
        ...base.player,
        currentEnergy: 60,
        currentFocus: 80,
      },
    };

    const { forecast } = assertMatchesAdvanceWeek(state);
    expect(forecast.burnoutRisk).toBe("none");
    expect(forecast.debtRisk).toBe("none");
    expect(forecast.jobTaskExpiring).toBe(false);
    expect(forecast.courseExpiring).toBe(false);
  });

  it("matches advanceWeek when employed with job stress and timed upkeep", () => {
    const base = createInitialRunState({ playerName: "Dev", careerGoalId: "climb_to_lead" });
    const state: CareerRunState = {
      ...base,
      currentJob: makeJob({ salary: 300, focusStress: 20 }),
      currentJobTask: makeTask({ duration: 3 }),
      timedUpkeeps: [{ id: "loan", amount: 50, weeksLeft: 4 }],
      player: {
        ...base.player,
        currentEnergy: 95,
        currentFocus: 50,
      },
    };

    const { forecast } = assertMatchesAdvanceWeek(state);
    expect(forecast.projectedEnergy).toBe(base.player.energyMax);
    expect(forecast.projectedFocus).toBe(45);
    expect(forecast.jobTaskExpiring).toBe(false);
  });

  it("projects course deadline expiry penalty and matches advanceWeek", () => {
    const base = createInitialRunState({ playerName: "Dev", careerGoalId: "climb_to_lead" });
    const state: CareerRunState = {
      ...base,
      currentCourse: makeCourse({ duration: 1 }),
      currentCourseFinalProject: makeFinalProject({ currentProgress: 40 }),
      player: {
        ...base.player,
        currentFocus: 50,
      },
    };

    const { forecast } = assertMatchesAdvanceWeek(state);
    expect(forecast.courseExpiring).toBe(true);
    expect(forecast.courseFocusPenalty).toBe(COURSE_EXPIRY_FOCUS_PENALTY);
  });

  it("projects job task deadline expiry penalty and firing risk on 3rd strike", () => {
    const base = createInitialRunState({ playerName: "Dev", careerGoalId: "climb_to_lead" });
    const state: CareerRunState = {
      ...base,
      currentJob: makeJob({ focusStress: 20 }),
      currentJobTask: makeTask({ duration: 1, currentProgress: 10 }),
      currentJobMissedTasks: 2,
      player: {
        ...base.player,
        currentFocus: 30,
      },
    };

    const { forecast, next } = assertMatchesAdvanceWeek(state);
    expect(forecast.jobTaskExpiring).toBe(true);
    expect(forecast.taskFocusPenalty).toBe(MISSED_TASK_FOCUS_PENALTY);
    expect(forecast.firingRisk).toBe(true);
    expect(next.currentJob).toBeNull();
  });

  it("projects both course and job task expiring in the same week", () => {
    const base = createInitialRunState({ playerName: "Dev", careerGoalId: "climb_to_lead" });
    const state: CareerRunState = {
      ...base,
      currentJob: makeJob({ focusStress: 20 }),
      currentJobTask: makeTask({ duration: 1, currentProgress: 10 }),
      currentCourse: makeCourse({ duration: 1 }),
      currentCourseFinalProject: makeFinalProject({ currentProgress: 10 }),
      player: {
        ...base.player,
        currentFocus: 40,
      },
    };

    const { forecast } = assertMatchesAdvanceWeek(state);
    expect(forecast.jobTaskExpiring).toBe(true);
    expect(forecast.courseExpiring).toBe(true);
    expect(forecast.projectedFocus).toBe(
      40 + base.player.focusRecovery - 20 - COURSE_EXPIRY_FOCUS_PENALTY - MISSED_TASK_FOCUS_PENALTY,
    );
  });

  it("flags burnout warning on first week hitting 0 Focus and defeat on second", () => {
    const base = createInitialRunState({ playerName: "Dev", careerGoalId: "climb_to_lead" });
    const warningState: CareerRunState = {
      ...base,
      currentJob: makeJob({ focusStress: 30 }),
      player: {
        ...base.player,
        currentFocus: 10,
      },
      consecutiveZeroFocusWeeks: 0,
    };

    const { forecast: warningForecast } = assertMatchesAdvanceWeek(warningState);
    expect(warningForecast.projectedFocus).toBe(0);
    expect(warningForecast.burnoutRisk).toBe("warning");

    const defeatState: CareerRunState = {
      ...warningState,
      consecutiveZeroFocusWeeks: 1,
    };
    const { forecast: defeatForecast, recap: defeatRecap } =
      assertMatchesAdvanceWeek(defeatState);
    expect(defeatForecast.burnoutRisk).toBe("defeat");
    expect(defeatRecap.careerOutcome).toBe("burnout");
  });

  it("flags debt warning when cash goes negative and defeat on bankruptcy", () => {
    const base = createInitialRunState({ playerName: "Dev", careerGoalId: "climb_to_lead" });
    const warningState: CareerRunState = {
      ...base,
      player: {
        ...base.player,
        money: 10,
      },
      consecutiveDebtWeeks: 0,
    };

    const { forecast: warningForecast } = assertMatchesAdvanceWeek(warningState);
    expect(warningForecast.projectedMoney).toBe(-30);
    expect(warningForecast.debtRisk).toBe("warning");

    const defeatState: CareerRunState = {
      ...warningState,
      consecutiveDebtWeeks: 2,
    };
    const { forecast: defeatForecast, recap: defeatRecap } =
      assertMatchesAdvanceWeek(defeatState);
    expect(defeatForecast.debtRisk).toBe("defeat");
    expect(defeatRecap.careerOutcome).toBe("bankruptcy");
  });

  it("flags debt defeat immediately when cash drops below insolvency floor", () => {
    const base = createInitialRunState({ playerName: "Dev", careerGoalId: "climb_to_lead" });
    const state: CareerRunState = {
      ...base,
      player: {
        ...base.player,
        money: -980,
      },
      consecutiveDebtWeeks: 0,
    };

    const { forecast, recap } = assertMatchesAdvanceWeek(state);
    expect(forecast.debtRisk).toBe("defeat");
    expect(recap.careerOutcome).toBe("bankruptcy");
  });
});
