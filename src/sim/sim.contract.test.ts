import { beforeAll, describe, expect, it } from "vitest";
import { CONTRACT_GUARDS, GDD_TARGETS } from "./constants";
import { runSimulation } from "./report";
import type { SimGroupSummary, SimReport } from "./types";

/**
 * Balance contract: a small, seeded sample of whole runs through the pure
 * engine, asserted loosely. Tight GDD targets that the current engine cannot
 * meet yet must be `it.todo`; none remain (#53 signed off every target).
 *
 * Tolerances live only in `constants.ts` (`CONTRACT_GUARDS`).
 */
const CONTRACT_RUNS = 60;
const CONTRACT_SEED = 20251215;

let report: SimReport;
let randomReport: SimReport;

function groupOf(
  source: SimReport,
  goal: SimGroupSummary["goal"],
): SimGroupSummary {
  const group = source.groups.find((entry) => entry.goal === goal);
  if (!group) throw new Error(`Missing ${goal} group in simulator report`);
  return group;
}

describe("balance simulator contract", () => {
  beforeAll(() => {
    report = runSimulation({
      runs: CONTRACT_RUNS,
      strategy: "competent",
      goal: "all",
      seed: CONTRACT_SEED,
    });
    randomReport = runSimulation({
      runs: 24,
      strategy: "random",
      goal: "all",
      seed: CONTRACT_SEED,
    });
  });

  it("plays every run to a terminal outcome inside the Career Horizon", () => {
    expect(report.runs.length).toBeGreaterThanOrEqual(CONTRACT_RUNS);
    for (const run of report.runs) {
      expect(run.outcome).not.toBeNull();
      expect(run.weeksPlayed).toBeGreaterThanOrEqual(0);
      expect(run.weeksPlayed).toBeLessThanOrEqual(
        GDD_TARGETS.careerHorizonWeeks,
      );
    }
    expect(report.runs.filter((run) => run.outcome === null)).toHaveLength(0);
  });

  it("keeps competent play winnable and random play mostly failing", () => {
    for (const goal of report.meta.goals) {
      const group = groupOf(report, goal);
      expect(group.winRate).toBeGreaterThanOrEqual(
        CONTRACT_GUARDS.competentWinRateMin,
      );
      expect(group.failureRate).toBeGreaterThanOrEqual(
        CONTRACT_GUARDS.competentFailureRate.min,
      );
      expect(group.failureRate).toBeLessThanOrEqual(
        CONTRACT_GUARDS.competentFailureRate.max,
      );
      if (group.weeksToWin.p50 !== null) {
        expect(group.weeksToWin.p50).toBeGreaterThanOrEqual(
          CONTRACT_GUARDS.competentMedianWinWeeks.min,
        );
        expect(group.weeksToWin.p50).toBeLessThanOrEqual(
          CONTRACT_GUARDS.competentMedianWinWeeks.max,
        );
      }
    }

    for (const goal of randomReport.meta.goals) {
      const group = groupOf(randomReport, goal);
      expect(group.failureRate).toBeGreaterThanOrEqual(
        CONTRACT_GUARDS.randomFailureRateMin,
      );
    }
  });

  it("gets the first job and first level early enough to stay a career", () => {
    for (const goal of report.meta.goals) {
      const group = groupOf(report, goal);
      expect(group.firstJobWeek.median).not.toBeNull();
      if (group.firstJobWeek.median !== null) {
        expect(group.firstJobWeek.median).toBeLessThanOrEqual(
          CONTRACT_GUARDS.firstJobWeekMax,
        );
      }
      const firstLevel = group.firstLevelWeek.p50;
      if (firstLevel !== null) {
        expect(firstLevel).toBeGreaterThanOrEqual(
          CONTRACT_GUARDS.firstLevelWeek.min,
        );
        expect(firstLevel).toBeLessThanOrEqual(
          CONTRACT_GUARDS.firstLevelWeek.max,
        );
      }
    }
  });

  it("lands the first job by the GDD Week and avoids early bankruptcy (#23)", () => {
    for (const goal of report.meta.goals) {
      const median = groupOf(report, goal).firstJobWeek.median;
      expect(median).not.toBeNull();
      expect(median!).toBeLessThanOrEqual(GDD_TARGETS.firstJobWeekMax);
    }
    const early = report.runs.filter(
      (run) => run.outcome === "bankruptcy" && run.weeksPlayed <= 50,
    );
    expect(early.length / report.runs.length).toBeLessThan(0.1);
  });

  it("keeps level growth and Work Session counts in range", () => {
    for (const goal of report.meta.goals) {
      const group = groupOf(report, goal);
      const levels = group.levelsPerRun.p50;
      if (levels !== null) {
        expect(levels).toBeGreaterThanOrEqual(CONTRACT_GUARDS.levelsPerRun.min);
        expect(levels).toBeLessThanOrEqual(CONTRACT_GUARDS.levelsPerRun.max);
      }
      if (group.tasks.sessionsPerTaskMean !== null) {
        expect(group.tasks.sessionsPerTaskMean).toBeGreaterThanOrEqual(
          CONTRACT_GUARDS.jobTaskSessions.min,
        );
        expect(group.tasks.sessionsPerTaskMean).toBeLessThanOrEqual(
          CONTRACT_GUARDS.jobTaskSessions.max,
        );
      }
      if (group.projects.sessionsPerProjectMean !== null) {
        expect(group.projects.sessionsPerProjectMean).toBeGreaterThanOrEqual(
          CONTRACT_GUARDS.finalProjectSessions.min,
        );
        expect(group.projects.sessionsPerProjectMean).toBeLessThanOrEqual(
          CONTRACT_GUARDS.finalProjectSessions.max,
        );
      }
    }
  });

  it("does not let one Career Goal collapse relative to the others", () => {
    const medians = report.meta.goals
      .map((goal) => groupOf(report, goal).weeksToWin.p50)
      .filter((median): median is number => median !== null && median > 0);
    expect(medians.length).toBeGreaterThan(1);
    const ratio = Math.max(...medians) / Math.min(...medians);
    expect(ratio).toBeLessThanOrEqual(CONTRACT_GUARDS.goalMedianSpreadRatioMax);
  });

  it("spends every level-up on a Perk pick", () => {
    for (const run of report.runs) {
      if (run.levelsGained > 0) {
        expect(run.perkPicks.length).toBeGreaterThan(0);
      }
    }
  });

  it("is deterministic: the same seed produces the same report", () => {
    const options = {
      runs: 12,
      strategy: "competent" as const,
      goal: "climb_to_lead" as const,
      seed: 424242,
    };
    const first = runSimulation(options);
    const second = runSimulation(options);

    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });

  it("draws Focused Session grades from the configurable distribution", () => {
    const focused = runSimulation({
      runs: 6,
      strategy: "grinder",
      goal: "climb_to_lead",
      seed: 7,
      focusedSessionChance: 1,
    });
    const grades = focused.groups[0].gradeDistribution;

    expect(grades.rounds).toBeGreaterThan(0);
    expect(
      Object.values(grades.counts).reduce((sum, count) => sum + count, 0),
    ).toBe(grades.rounds);
    expect(grades.counts.F).toBeGreaterThan(0);

    const forced = runSimulation({
      runs: 3,
      strategy: "grinder",
      goal: "climb_to_lead",
      seed: 9,
      focusedSessionChance: 1,
      gradeDistribution: { S: 0, A: 0, B: 0, C: 1, F: 0 },
    });
    const forcedGrades = forced.groups[0].gradeDistribution;
    expect(forcedGrades.rounds).toBeGreaterThan(0);
    expect(forcedGrades.counts.C).toBe(forcedGrades.rounds);
    expect(forcedGrades.counts.S).toBe(0);
    expect(forcedGrades.counts.F).toBe(0);
  });

  it("pays Focused Sessions with the engine rules: Focus cost, streak and stats", () => {
    const plain = runSimulation({
      runs: 4,
      strategy: "grinder",
      goal: "climb_to_lead",
      seed: 11,
    });
    const focused = runSimulation({
      runs: 4,
      strategy: "grinder",
      goal: "climb_to_lead",
      seed: 11,
      focusedSessionChance: 1,
      gradeDistribution: { S: 0, A: 0, B: 0, C: 0, F: 1 },
    });
    expect(plain.groups[0].gradeDistribution.rounds).toBe(0);
    const forced = focused.groups[0].gradeDistribution;
    expect(forced.rounds).toBeGreaterThan(0);
    expect(forced.counts.F).toBe(forced.rounds);
    // F rounds cost 10 Focus each, so the Focus floor is hit more than without them.
    expect(focused.groups[0].focus.medianMinFocus).toBeLessThanOrEqual(
      plain.groups[0].focus.medianMinFocus,
    );
  });

  describe("GDD balance targets (C4, acceptance command: --runs 500 --seed 1)", () => {
    let targetReport: SimReport;
    beforeAll(() => {
      targetReport = runSimulation({
        runs: 500,
        strategy: "competent",
        goal: "all",
        seed: 1,
      });
    }, 120_000);

    it("competent median winning run lands in 150–250 Weeks for every goal", () => {
      for (const goal of targetReport.meta.goals) {
        const p50 = groupOf(targetReport, goal).weeksToWin.p50;
        expect(p50).not.toBeNull();
        expect(p50!).toBeGreaterThanOrEqual(GDD_TARGETS.winningRunWeeks.min);
        expect(p50!).toBeLessThanOrEqual(GDD_TARGETS.winningRunWeeks.max);
      }
    });

    it("competent run failure rate lands in 10–25% for every goal", () => {
      for (const goal of targetReport.meta.goals) {
        const rate = groupOf(targetReport, goal).failureRate;
        expect(rate).toBeGreaterThanOrEqual(
          GDD_TARGETS.competentFailureRate.min,
        );
        expect(rate).toBeLessThanOrEqual(GDD_TARGETS.competentFailureRate.max);
      }
    });

    it("each Career Goal's median weeks to win is within ±20% of the others", () => {
      const medians = targetReport.meta.goals.map(
        (goal) => groupOf(targetReport, goal).weeksToWin.p50!,
      );
      const mean = medians.reduce((sum, value) => sum + value, 0) / medians.length;
      for (const median of medians) {
        expect(Math.abs(median - mean) / mean).toBeLessThanOrEqual(
          GDD_TARGETS.goalMedianSpreadPercent,
        );
      }
    });

    it("first level-up lands in Week 2–4 (median across all goals)", () => {
      const weeks = targetReport.runs
        .map((run) => run.firstLevelWeek)
        .filter((week): week is number => week !== null)
        .sort((x, y) => x - y);
      const median = weeks[Math.floor(weeks.length / 2)];
      expect(median).toBeGreaterThanOrEqual(GDD_TARGETS.firstLevelWeek.min);
      expect(median).toBeLessThanOrEqual(GDD_TARGETS.firstLevelWeek.max);
    });

    it("15–25 level-ups per run (median per goal)", () => {
      for (const goal of targetReport.meta.goals) {
        const p50 = groupOf(targetReport, goal).levelsPerRun.p50;
        expect(p50).not.toBeNull();
        expect(p50!).toBeGreaterThanOrEqual(GDD_TARGETS.levelsPerRun.min);
        expect(p50!).toBeLessThanOrEqual(GDD_TARGETS.levelsPerRun.max);
      }
    });

    it("Job Task completion costs 3–6 Work Sessions (mean across goals)", () => {
      const values = targetReport.groups.map(
        (group) => group.tasks.sessionsPerTaskMean!,
      );
      const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
      expect(mean).toBeGreaterThanOrEqual(GDD_TARGETS.jobTaskSessions.min);
      expect(mean).toBeLessThanOrEqual(GDD_TARGETS.jobTaskSessions.max);
    });

    it("Course Final Project completion costs 3–8 Work Sessions (mean across goals)", () => {
      const values = targetReport.groups.map(
        (group) => group.projects.sessionsPerProjectMean!,
      );
      const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
      expect(mean).toBeGreaterThanOrEqual(GDD_TARGETS.finalProjectSessions.min);
      expect(mean).toBeLessThanOrEqual(GDD_TARGETS.finalProjectSessions.max);
    });

    it("first job offer is accepted by Week 6", () => {
      for (const goal of targetReport.meta.goals) {
        const median = groupOf(targetReport, goal).firstJobWeek.median;
        expect(median).not.toBeNull();
        expect(median!).toBeLessThanOrEqual(GDD_TARGETS.firstJobWeekMax);
      }
    });
  });
});
