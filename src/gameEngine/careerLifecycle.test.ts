import { describe, expect, it } from "vitest";
import enCareer from "../locales/en/career.json";
import esCareer from "../locales/es/career.json";
import { advanceWeek } from "./advanceWeek";
import { decompress } from "./decompress";
import {
  createInitialPersistedState,
  createInitialRunState,
  resetCareerRunState,
} from "./initialRun";
import type { PassiveItem } from "./interfaces/Item";
import type { Job } from "./interfaces/Job";
import type { Task } from "./interfaces/Task";
import { acceptJobOffer } from "./jobApplications";
import {
  acceptConversionOffer,
  claimJobTaskReward,
  requestPromotion,
} from "./jobEngine";
import {
  PERSISTENCE_VERSION,
  extractPersistedState,
  migratePersistedState,
} from "./persistence";
import {
  BANKRUPTCY_DEBT_WEEKS_LIMIT,
  BANKRUPTCY_INSOLVENCY_FLOOR,
  BURNOUT_ZERO_FOCUS_LIMIT,
  CAREER_GOALS,
  CAREER_HORIZON_WEEKS,
  getPersonalBestsByGoal,
  FINANCIAL_FREEDOM_TARGET_MONEY,
  POLYGLOT_TARGET_SKILL,
  appendScorecardToHistory,
  buildCareerScorecard,
  calculateCareerGrade,
  calculateMinigameMasteryBonus,
  calculateTempoBonus,
  GRADE_A_MIN,
  GRADE_B_MIN,
  GRADE_C_MIN,
  GRADE_S_MIN,
  GRADE_THRESHOLDS,
  gradeForScore,
  calculateNetWorth,
  checkImmediateCareerGoalVictory,
  continueEndlessMode,
  enterCareerSetup,
  estimateGoalWeeksRemaining,
  evaluateCareerGoalProgress,
  getCareerGoalMilestone,
  isCareerGoalAchieved,
  startNewCareer,
  summarizeCareerHistory,
  updateRunPeakMetrics,
} from "./careerLifecycle";

function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: "front_end_dev_jr-startup_base",
    title: "Front-End Developer",
    description: "Build UI",
    seniorityLevel: "Junior",
    company: "EchoTech",
    salary: 300,
    salaryModifier: 1,
    isRemote: false,
    isBookmarked: false,
    requirements: { minExperience: 0 },
    otherApplicants: 10,
    statImpact: { focus: 10, energy: 10 },
    ...overrides,
  };
}

describe("New Career Setup & Career Goal tracking", () => {
  it("exposes all three Career Goals and starts a fresh active Career Run while preserving cross-run meta", () => {
    expect(CAREER_GOALS.map((goal) => goal.id)).toEqual([
      "climb_to_lead",
      "financial_freedom",
      "full_stack_polyglot",
    ]);

    const initial = createInitialPersistedState();
    initial.currentWeek = 45;
    initial.player.money = 8200;
    initial.unlockedThemes = ["dark", "light", "monokai"];
    initial.theme = "monokai";
    initial.language = "es";
    initial.careerHistory = [
      {
        id: "prev-1",
        playerName: "Grace",
        completedAt: "2026-01-01T00:00:00.000Z",
        outcome: "goal_achieved",
        careerGoalId: "climb_to_lead",
        grade: "A",
        weeksPlayed: 220,
        peakSeniority: "Lead",
        peakSalary: 1400,
        netWorth: 30000,
        highestLevel: 12,
        tasksCompleted: 30,
        coursesCompleted: 6,
        acquiredPerks: ["deep_focus"],
      },
    ];

    const started = startNewCareer(initial, {
      playerName: "  Ada Lovelace  ",
      careerGoalId: "financial_freedom",
    });

    expect(started.isFirstTime).toBe(false);
    expect(started.runStatus).toBe("active");
    expect(started.careerGoalId).toBe("financial_freedom");
    expect(started.player.name).toBe("Ada Lovelace");
    expect(started.currentWeek).toBe(0);
    expect(started.player.money).toBe(250);
    expect(started.isEndlessMode).toBe(false);
    expect(started.consecutiveZeroFocusWeeks).toBe(0);
    expect(started.consecutiveDebtWeeks).toBe(0);
    expect(started.peakSeniority).toBe("Unemployed");
    expect(started.peakSalary).toBe(0);
    expect(started.totalTasksCompleted).toBe(0);
    expect(started.promotionsEarned).toBe(0);
    expect(started.activeScorecard).toBeNull();
    expect(started.hasRecordedRunScorecard).toBe(false);

    // Cross-run meta preserved
    expect(started.careerHistory).toHaveLength(1);
    expect(started.unlockedThemes).toEqual(["dark", "light", "monokai"]);
    expect(started.theme).toBe("monokai");
    expect(started.language).toBe("es");

    const backToSetup = enterCareerSetup(started);
    expect(backToSetup.runStatus).toBe("setup");
    expect(backToSetup.isFirstTime).toBe(true);
    expect(backToSetup.careerHistory).toHaveLength(1);
    expect(backToSetup.unlockedThemes).toEqual(["dark", "light", "monokai"]);
  });

  it("evaluates Climb to Lead progress and achievement accurately", () => {
    const run = createInitialRunState({
      playerName: "Ada",
      careerGoalId: "climb_to_lead",
      startImmediately: true,
    });

    expect(isCareerGoalAchieved(run)).toBe(false);
    expect(evaluateCareerGoalProgress(run)).toMatchObject({
      goalId: "climb_to_lead",
      isAchieved: false,
      progressPercent: 0,
      currentSeniority: "Unemployed",
    });

    const midRun = updateRunPeakMetrics(
      { ...run, currentJob: makeJob({ seniorityLevel: "Mid-Level", salary: 650 }) },
    );
    expect(midRun.peakSeniority).toBe("Mid-Level");
    expect(midRun.peakSalary).toBe(650);
    expect(isCareerGoalAchieved(midRun)).toBe(false);
    expect(evaluateCareerGoalProgress(midRun).progressPercent).toBe(67);

    const leadRun = updateRunPeakMetrics({
      ...midRun,
      currentJob: makeJob({ seniorityLevel: "Lead", salary: 1500 }),
    });
    expect(leadRun.peakSeniority).toBe("Lead");
    expect(leadRun.peakSalary).toBe(1500);
    expect(isCareerGoalAchieved(leadRun)).toBe(true);
    expect(evaluateCareerGoalProgress(leadRun)).toMatchObject({
      goalId: "climb_to_lead",
      isAchieved: true,
      progressPercent: 100,
      currentSeniority: "Lead",
    });
  });

  it("evaluates Financial Freedom ($95,000 cash) progress and achievement accurately", () => {
    expect(FINANCIAL_FREEDOM_TARGET_MONEY).toBe(95000);
    const run = createInitialRunState({
      careerGoalId: "financial_freedom",
      startImmediately: true,
    });
    run.player.money = 47500;

    expect(isCareerGoalAchieved(run)).toBe(false);
    expect(evaluateCareerGoalProgress(run)).toMatchObject({
      goalId: "financial_freedom",
      isAchieved: false,
      progressPercent: 50,
      currentValue: 47500,
      targetValue: 95000,
    });

    run.player.money = 95000;
    expect(isCareerGoalAchieved(run)).toBe(true);
    expect(evaluateCareerGoalProgress(run).progressPercent).toBe(100);
  });

  it("evaluates Full-Stack Polyglot (>=95 in both frontEnd and backEnd) progress and achievement accurately", () => {
    expect(POLYGLOT_TARGET_SKILL).toBe(95);
    const run = createInitialRunState({
      careerGoalId: "full_stack_polyglot",
      startImmediately: true,
    });
    run.player.skills.specializations.frontEnd = 95;
    run.player.skills.specializations.backEnd = 38;

    // Only frontEnd reached target -> NOT achieved yet
    expect(isCareerGoalAchieved(run)).toBe(false);
    const partial = evaluateCareerGoalProgress(run);
    expect(partial.isAchieved).toBe(false);
    expect(partial.frontEndSkill).toBe(95);
    expect(partial.backEndSkill).toBe(38);
    expect(partial.progressPercent).toBe(70); // (95 + 38) / 190 = 70%

    run.player.skills.specializations.backEnd = 95;
    expect(isCareerGoalAchieved(run)).toBe(true);
    expect(evaluateCareerGoalProgress(run).progressPercent).toBe(100);
  });
});

describe("Career Scorecard grading (S-D), Endless Mode, and Career History", () => {
  const sampleCatalog: PassiveItem[] = [
    {
      id: "desk-1",
      name: "Ergonomic Desk",
      category: "focus",
      itemType: "passive",
      description: "Desk",
      imgSrc: "desk.png",
      cost: 1000,
      tier: 1,
      statImpact: {},
    },
  ];

  it("computes net worth including 50% resale value of owned passive items and grades runs across S, A, B, C, and D", () => {
    // D grade: early rookie defeat
    const dRun = createInitialRunState({ startImmediately: true });
    dRun.currentWeek = 5;
    dRun.player.money = 50;
    expect(calculateNetWorth(dRun, sampleCatalog)).toBe(50);
    expect(calculateCareerGrade(dRun, "burnout", sampleCatalog).grade).toBe("D");

    // D grade: modest Junior career horizon still scores below the C line
    const lowRun = createInitialRunState({ startImmediately: true });
    lowRun.currentWeek = 520;
    lowRun.peakSeniority = "Junior";
    lowRun.player.money = 4000;
    lowRun.player.level = 5;
    lowRun.totalTasksCompleted = 9;
    lowRun.player.completedCoursesIds = ["html-1", "css-1"];
    expect(calculateCareerGrade(lowRun, "career_horizon", sampleCatalog)).toEqual({
      grade: "D",
      score: 29,
    });

    // C grade: solid Mid-Level career horizon
    const cRun = createInitialRunState({ startImmediately: true });
    cRun.currentWeek = 520;
    cRun.peakSeniority = "Mid-Level";
    cRun.player.money = 12000;
    cRun.player.level = 7;
    cRun.totalTasksCompleted = 15;
    cRun.player.completedCoursesIds = ["html-1", "css-1", "js-1", "react-1"];
    expect(calculateCareerGrade(cRun, "career_horizon", sampleCatalog).grade).toBe(
      "C",
    );

    // B grade: Senior with healthy savings at the horizon
    const bRun = createInitialRunState({ startImmediately: true });
    bRun.currentWeek = 520;
    bRun.peakSeniority = "Senior";
    bRun.player.money = 28000;
    bRun.player.level = 10;
    bRun.player.programmingSkills = 75;
    bRun.player.softSkills = 60;
    bRun.player.learningSkills = 50;
    bRun.player.skills.specializations.frontEnd = 85;
    bRun.totalTasksCompleted = 22;
    bRun.player.completedCoursesIds = ["html-1", "css-1", "js-1", "ts-1", "react-1", "next-1"];
    expect(calculateCareerGrade(bRun, "career_horizon", sampleCatalog).grade).toBe(
      "B",
    );

    // A grade: maxed Lead career reaching the horizon without a goal victory
    const aRun = createInitialRunState({ startImmediately: true });
    aRun.currentWeek = 520;
    aRun.peakSeniority = "Lead";
    aRun.player.money = 95000;
    aRun.player.level = 11;
    aRun.player.programmingSkills = 100;
    aRun.player.softSkills = 100;
    aRun.player.learningSkills = 100;
    aRun.player.skills.specializations.frontEnd = 100;
    aRun.totalTasksCompleted = 30;
    aRun.player.completedCoursesIds = Array.from({ length: 10 }, (_, i) => `c-${i}`);
    expect(calculateCareerGrade(aRun, "career_horizon", sampleCatalog).grade).toBe(
      "A",
    );

    // S grade: a fast, maxed Lead victory (tempo bonus) with passive assets
    const sRun = createInitialRunState({ startImmediately: true });
    sRun.currentWeek = 150;
    sRun.peakSeniority = "Lead";
    sRun.peakSalary = 1600;
    sRun.player.money = 95000;
    sRun.player.ownedPassiveItemsIds = ["desk-1"];
    sRun.player.level = 13;
    sRun.player.programmingSkills = 100;
    sRun.player.softSkills = 100;
    sRun.player.learningSkills = 100;
    sRun.player.skills.specializations.frontEnd = 100;
    sRun.totalTasksCompleted = 30;
    sRun.player.completedCoursesIds = Array.from({ length: 10 }, (_, i) => `c-${i}`);

    expect(calculateNetWorth(sRun, sampleCatalog)).toBe(95500);
    expect(calculateCareerGrade(sRun, "goal_achieved", sampleCatalog).grade).toBe(
      "S",
    );

    // Defeat caps grade at B even with high stats
    expect(calculateCareerGrade(sRun, "burnout", sampleCatalog).grade).toBe("B");
  });

  it("maps scores to grades at the tuned thresholds", () => {
    expect(GRADE_THRESHOLDS.map((entry) => entry.grade)).toEqual(["S", "A", "B", "C"]);
    expect(gradeForScore(GRADE_S_MIN)).toBe("S");
    expect(gradeForScore(GRADE_S_MIN - 1)).toBe("A");
    expect(gradeForScore(GRADE_A_MIN)).toBe("A");
    expect(gradeForScore(GRADE_A_MIN - 1)).toBe("B");
    expect(gradeForScore(GRADE_B_MIN)).toBe("B");
    expect(gradeForScore(GRADE_B_MIN - 1)).toBe("C");
    expect(gradeForScore(GRADE_C_MIN)).toBe("C");
    expect(gradeForScore(GRADE_C_MIN - 1)).toBe("D");
  });

  it("scales the tempo bonus linearly from Week 150 (+10) to Week 300 (0), goal victories only", () => {
    expect(calculateTempoBonus("goal_achieved", 1)).toBe(10);
    expect(calculateTempoBonus("goal_achieved", 150)).toBe(10);
    expect(calculateTempoBonus("goal_achieved", 225)).toBe(5);
    expect(calculateTempoBonus("goal_achieved", 300)).toBe(0);
    expect(calculateTempoBonus("goal_achieved", 450)).toBe(0);
    for (const outcome of ["career_horizon", "burnout", "bankruptcy"] as const) {
      expect(calculateTempoBonus(outcome, 100)).toBe(0);
    }
    let previous = Infinity;
    for (let week = 100; week <= 320; week += 10) {
      const bonus = calculateTempoBonus("goal_achieved", week);
      expect(bonus).toBeLessThanOrEqual(previous);
      previous = bonus;
    }
  });

  it("adds the tempo bonus to the score", () => {
    const run = createInitialRunState({ startImmediately: true });
    run.currentWeek = 150;
    const fast = calculateCareerGrade(run, "goal_achieved", sampleCatalog).score;
    run.currentWeek = 300;
    const slow = calculateCareerGrade(run, "goal_achieved", sampleCatalog).score;
    expect(fast - slow).toBe(10);
  });

  it("guards minigame mastery: no input, few rounds or a low average never cost score", () => {
    expect(calculateMinigameMasteryBonus()).toBe(0);
    expect(calculateMinigameMasteryBonus(null)).toBe(0);
    expect(calculateMinigameMasteryBonus({ rounds: 9, averageGradeValue: 1 })).toBe(0);
    expect(calculateMinigameMasteryBonus({ rounds: 20, averageGradeValue: 0.5 })).toBe(0);
    expect(calculateMinigameMasteryBonus({ rounds: 10, averageGradeValue: 0.75 })).toBe(5);

    const run = createInitialRunState({ startImmediately: true });
    const base = calculateCareerGrade(run, "career_horizon", sampleCatalog).score;
    const withMastery = calculateCareerGrade(run, "career_horizon", sampleCatalog, {
      rounds: 12,
      averageGradeValue: 0.9,
    }).score;
    expect(withMastery - base).toBe(5);
  });

  it("builds a complete CareerScorecard including peakSalary and acquiredPerks from player", () => {
    const run = createInitialRunState({
      playerName: "Linus",
      careerGoalId: "climb_to_lead",
      startImmediately: true,
    });
    run.currentWeek = 180;
    run.peakSeniority = "Lead";
    run.peakSalary = 1550;
    run.totalTasksCompleted = 24;
    run.player.money = 22000;
    run.player.level = 11;
    run.player.completedCoursesIds = ["html-1", "react-1", "node-1"];
    run.player.acquiredPerks = ["deep_reserves", "lucky_break"];

    const scorecard = buildCareerScorecard(run, "goal_achieved", {
      completedAt: "2026-08-01T10:00:00.000Z",
      itemsCatalog: sampleCatalog,
    });

    expect(scorecard).toMatchObject({
      playerName: "Linus",
      completedAt: "2026-08-01T10:00:00.000Z",
      outcome: "goal_achieved",
      careerGoalId: "climb_to_lead",
      weeksPlayed: 180,
      peakSeniority: "Lead",
      peakSalary: 1550,
      netWorth: 22000,
      highestLevel: 11,
      tasksCompleted: 24,
      coursesCompleted: 3,
      acquiredPerks: ["deep_reserves", "lucky_break"],
    });
    expect(["S", "A", "B", "C", "D"]).toContain(scorecard.grade);
  });

  it("triggers immediate victory on Career Goal completion, appends once to careerHistory, and supports Continue Endless", () => {
    const persisted = createInitialPersistedState({
      playerName: "Grace",
      careerGoalId: "climb_to_lead",
      startImmediately: true,
    });
    persisted.currentWeek = 140;
    persisted.currentJob = makeJob({ seniorityLevel: "Lead", salary: 1450 });

    const { state: wonState, scorecard } = checkImmediateCareerGoalVictory(
      persisted,
      { completedAt: "2026-08-02T00:00:00.000Z" },
    );

    expect(scorecard).not.toBeNull();
    expect(scorecard?.outcome).toBe("goal_achieved");
    expect(wonState.runStatus).toBe("completed");
    expect(wonState.activeScorecard).toEqual(scorecard);
    expect(wonState.hasRecordedRunScorecard).toBe(true);
    expect(wonState.careerHistory).toHaveLength(1);
    expect(wonState.careerHistory[0]).toEqual(scorecard);

    // Continue Endless clears modal, sets isEndlessMode = true, restores active status
    const endless = continueEndlessMode(wonState);
    expect(endless.ok).toBe(true);
    if (!endless.ok) return;
    expect(endless.state.isEndlessMode).toBe(true);
    expect(endless.state.runStatus).toBe("active");
    expect(endless.state.activeScorecard).toBeNull();

    // Repeat victory checks in Endless Mode are suppressed
    const repeatCheck = checkImmediateCareerGoalVictory(endless.state);
    expect(repeatCheck.scorecard).toBeNull();
    expect(repeatCheck.state.activeScorecard).toBeNull();
    expect(repeatCheck.state.careerHistory).toHaveLength(1);

    // Defeat cannot continue endless
    const failedRun = createInitialRunState({ startImmediately: true });
    failedRun.runStatus = "failed";
    failedRun.activeScorecard = buildCareerScorecard(failedRun, "burnout", {
      completedAt: "2026-08-03T00:00:00.000Z",
    });
    expect(continueEndlessMode(failedRun)).toEqual({
      ok: false,
      error: "cannotContinueEndless",
    });
  });

  it("summarizes Career History with best grade, best run highlight, and deduplicated entries", () => {
    const emptySummary = summarizeCareerHistory([]);
    expect(emptySummary).toEqual({
      totalRuns: 0,
      victories: 0,
      bestGrade: null,
      bestRun: null,
      highestNetWorth: 0,
      longestRunWeeks: 0,
    });

    const cCard = buildCareerScorecard(
      {
        ...createInitialRunState({ playerName: "Rookie", startImmediately: true }),
        currentWeek: 50,
        peakSeniority: "Junior",
        player: {
          ...createInitialRunState().player,
          name: "Rookie",
          money: 3000,
          level: 4,
        },
      },
      "burnout",
      { id: "run-1", completedAt: "2026-01-01T00:00:00.000Z" },
    );

    const sCard = buildCareerScorecard(
      {
        ...createInitialRunState({ playerName: "Legend", startImmediately: true }),
        currentWeek: 300,
        peakSeniority: "Lead",
        peakSalary: 1800,
        totalTasksCompleted: 35,
        player: {
          ...createInitialRunState().player,
          name: "Legend",
          money: 60000,
          level: 15,
          programmingSkills: 95,
          softSkills: 85,
          learningSkills: 80,
          completedCoursesIds: Array.from({ length: 10 }, (_, i) => `c-${i}`),
        },
      },
      "goal_achieved",
      { id: "run-2", completedAt: "2026-02-01T00:00:00.000Z" },
    );

    let history = appendScorecardToHistory([], cCard);
    history = appendScorecardToHistory(history, sCard);
    // Duplicate ID is ignored
    history = appendScorecardToHistory(history, sCard);

    expect(history).toHaveLength(2);
    expect(history[0].id).toBe("run-2");

    const summary = summarizeCareerHistory(history);
    expect(summary.totalRuns).toBe(2);
    expect(summary.victories).toBe(1);
    expect(sCard.grade).toBe("B");
    expect(summary.bestGrade).toBe("B");
    expect(summary.bestRun?.id).toBe("run-2");
    expect(summary.highestNetWorth).toBe(60000);
    expect(summary.longestRunWeeks).toBe(300);
  });
});

describe("Burnout, Bankruptcy, Career Horizon & Endless Mode in advanceWeek", () => {
  it("warns on 1st week at 0 Focus, allows Decompress recovery to clear streak, and triggers Burnout on 2nd consecutive 0-Focus week", () => {
    expect(BURNOUT_ZERO_FOCUS_LIMIT).toBe(2);

    let run = createInitialPersistedState({
      playerName: "BurnoutTester",
      careerGoalId: "climb_to_lead",
      startImmediately: true,
    });
    run.currentJob = makeJob({
      salary: 200,
      statImpact: { focus: 25, energy: 10 }, // net -10 focus/week
    });
    run.player.currentFocus = 10;
    run.player.currentEnergy = 60;

    // Week 1: Focus hits 0 -> Warning (streak 1/2), run still active
    const week1 = advanceWeek(run, () => 0.9);
    run = week1.state;
    expect(run.player.currentFocus).toBe(0);
    expect(run.consecutiveZeroFocusWeeks).toBe(1);
    expect(run.runStatus).toBe("active");
    expect(run.activeScorecard).toBeNull();
    expect(week1.recap.requiresModal).toBe(true);
    expect(week1.recap.alerts.some((a) => a.id === "focus_depleted")).toBe(true);

    // Branch A: Decompress +15 Focus -> next week ends at 5 Focus -> streak resets to 0!
    const decompressed = decompress(run);
    expect(decompressed.ok).toBe(true);
    if (!decompressed.ok) return;
    const survived = advanceWeek(decompressed.state, () => 0.9);
    expect(survived.state.player.currentFocus).toBe(5);
    expect(survived.state.consecutiveZeroFocusWeeks).toBe(0);
    expect(survived.state.runStatus).toBe("active");
    expect(survived.state.activeScorecard).toBeNull();

    // Branch B: Advance again without recovering -> 2nd consecutive week at 0 Focus -> Burnout defeat!
    const defeated = advanceWeek(run, () => 0);
    expect(defeated.state.consecutiveZeroFocusWeeks).toBe(2);
    expect(defeated.state.runStatus).toBe("failed");
    expect(defeated.state.activeScorecard).not.toBeNull();
    expect(defeated.state.activeScorecard?.outcome).toBe("burnout");
    expect(defeated.state.randomEvents.pendingEvent).toBeNull();
    expect(defeated.state.careerHistory).toHaveLength(1);
    expect(defeated.state.careerHistory[0].outcome).toBe("burnout");
    expect(defeated.state.hasRecordedRunScorecard).toBe(true);

    // Further week advancement is blocked once run has ended
    const blocked = advanceWeek(defeated.state, () => 0.5);
    expect(blocked.state.currentWeek).toBe(defeated.state.currentWeek);
    expect(blocked.recap.blockedByRunEnd).toBe(true);
  });

  it("tracks 3-week Bankruptcy grace warnings, resets when cash recovers >= $0, and triggers Bankruptcy on 3rd week or cash < -$1,000", () => {
    expect(BANKRUPTCY_DEBT_WEEKS_LIMIT).toBe(3);
    expect(BANKRUPTCY_INSOLVENCY_FLOOR).toBe(-1000);

    const run = createInitialPersistedState({
      playerName: "DebtTester",
      careerGoalId: "financial_freedom",
      startImmediately: true,
    });
    run.player.money = 10; // -40/week -> -30, -70, -110

    // Debt week 1/3
    const w1 = advanceWeek(run, () => 0.9);
    expect(w1.state.player.money).toBe(-30);
    expect(w1.state.consecutiveDebtWeeks).toBe(1);
    expect(w1.state.runStatus).toBe("active");
    expect(w1.recap.alerts).toContainEqual(
      expect.objectContaining({
        id: "negative_balance",
        params: expect.objectContaining({ debtWeeks: 1, maxDebtWeeks: 3 }),
      }),
    );

    // Debt week 2/3
    const w2 = advanceWeek(w1.state, () => 0.9);
    expect(w2.state.player.money).toBe(-70);
    expect(w2.state.consecutiveDebtWeeks).toBe(2);
    expect(w2.state.runStatus).toBe("active");
    expect(w2.recap.alerts).toContainEqual(
      expect.objectContaining({
        id: "negative_balance",
        params: expect.objectContaining({ debtWeeks: 2, maxDebtWeeks: 3 }),
      }),
    );

    // Recovery branch: paying off debt resets streak to 0
    const recoveredInput = {
      ...w2.state,
      player: { ...w2.state.player, money: 200 },
    };
    const recovered = advanceWeek(recoveredInput, () => 0.9);
    expect(recovered.state.player.money).toBe(160);
    expect(recovered.state.consecutiveDebtWeeks).toBe(0);
    expect(recovered.state.runStatus).toBe("active");

    // 3rd consecutive debt week -> Bankruptcy defeat!
    const w3 = advanceWeek(w2.state, () => 0.9);
    expect(w3.state.player.money).toBe(-110);
    expect(w3.state.consecutiveDebtWeeks).toBe(3);
    expect(w3.state.runStatus).toBe("failed");
    expect(w3.state.activeScorecard?.outcome).toBe("bankruptcy");
    expect(w3.state.careerHistory).toHaveLength(1);

    // Insolvency floor check: -$1,000 exact is NOT below -$1,000, while -$1,001 triggers immediate Bankruptcy!
    const exactFloorRun = createInitialPersistedState({ startImmediately: true });
    exactFloorRun.player.money = -960; // -960 - 40 = -1000
    const exactTick = advanceWeek(exactFloorRun, () => 0.9);
    expect(exactTick.state.player.money).toBe(-1000);
    expect(exactTick.state.runStatus).toBe("active");
    expect(exactTick.state.consecutiveDebtWeeks).toBe(1);

    const belowFloorRun = createInitialPersistedState({ startImmediately: true });
    belowFloorRun.player.money = -961; // -961 - 40 = -1001 < -1000
    const instantBankrupt = advanceWeek(belowFloorRun, () => 0.9);
    expect(instantBankrupt.state.player.money).toBe(-1001);
    expect(instantBankrupt.state.runStatus).toBe("failed");
    expect(instantBankrupt.state.activeScorecard?.outcome).toBe("bankruptcy");
    expect(instantBankrupt.state.careerHistory).toHaveLength(1);
  });

  it("triggers Career Horizon at Week 520, supports Endless Mode without repeat popups, and still allows Burnout in Endless Mode without duplicating history", () => {
    expect(CAREER_HORIZON_WEEKS).toBe(520);

    const run = createInitialPersistedState({
      playerName: "Veteran",
      careerGoalId: "climb_to_lead",
      startImmediately: true,
    });
    run.currentWeek = 519;
    run.peakSeniority = "Senior";
    run.peakSalary = 1200;
    run.totalTasksCompleted = 24;
    run.player.money = 28000;
    run.player.level = 10;
    run.currentJob = makeJob({
      seniorityLevel: "Senior",
      salary: 1200,
      statImpact: { focus: 10, energy: 10 },
    });

    const horizonTick = advanceWeek(run, () => 0.9);
    expect(horizonTick.state.currentWeek).toBe(520);
    expect(horizonTick.state.runStatus).toBe("completed");
    expect(horizonTick.state.activeScorecard?.outcome).toBe("career_horizon");
    expect(horizonTick.state.activeScorecard?.weeksPlayed).toBe(520);
    expect(horizonTick.state.careerHistory).toHaveLength(1);

    const endless = continueEndlessMode(horizonTick.state);
    expect(endless.ok).toBe(true);
    if (!endless.ok) return;

    // Week 521 in Endless Mode does NOT re-trigger horizon or goal popup even if holding Lead
    const endlessWithLead = {
      ...endless.state,
      currentJob: makeJob({
        seniorityLevel: "Lead",
        salary: 1500,
        statImpact: { focus: 25, energy: 10 },
      }),
      player: { ...endless.state.player, currentFocus: 0 },
      consecutiveZeroFocusWeeks: 1,
    };

    // First verify normal week 521 without burnout does not pop victory/horizon
    const safeEndless = advanceWeek(endless.state, () => 0.9);
    expect(safeEndless.state.currentWeek).toBe(521);
    expect(safeEndless.state.runStatus).toBe("active");
    expect(safeEndless.state.activeScorecard).toBeNull();

    // Now verify Burnout STILL ends Endless Mode, without adding a 2nd Career History entry for the same run
    const endlessBurnout = advanceWeek(endlessWithLead, () => 0.9);
    expect(endlessBurnout.state.runStatus).toBe("failed");
    expect(endlessBurnout.state.activeScorecard?.outcome).toBe("burnout");
    expect(endlessBurnout.state.careerHistory).toHaveLength(1);
    expect(endlessBurnout.state.careerHistory[0].outcome).toBe("career_horizon");
  });

  it("tracks totalTasksCompleted, promotionsEarned, peakSeniority, and peakSalary across job engine actions and persists cleanly", () => {
    let persisted = createInitialPersistedState({
      playerName: "Climber",
      careerGoalId: "climb_to_lead",
      startImmediately: true,
    });
    const offeredJob = makeJob({
      id: "front_end_dev_jr-legacy_base",
      seniorityLevel: "Junior",
      company: "Capital Trust Co.",
      salary: 390,
      salaryModifier: 1.3,
      applicationStatus: "offered",
      promotions: ["front_end_dev_mid"],
    });
    persisted.availableJobs = [offeredJob];

    const accepted = acceptJobOffer(persisted, offeredJob.id, () => 0.1);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    persisted = accepted.state;
    expect(persisted.peakSeniority).toBe("Junior");
    expect(persisted.peakSalary).toBe(390);

    // Complete & claim a job task -> increments totalTasksCompleted
    const doneTask: Task = {
      name: "Ship feature",
      duration: 2,
      requiredProgress: 50,
      currentProgress: 50,
      costPerProgress: 10,
      rewardExp: 60,
      difficulty: 1,
    };
    persisted = { ...persisted, currentJobTask: doneTask };
    const claimed = claimJobTaskReward(persisted, () => 0.1);
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;
    persisted = claimed.state;
    expect(persisted.totalTasksCompleted).toBe(1);

    // Promotion increments promotionsEarned & updates peakSeniority / peakSalary
    persisted = {
      ...persisted,
      currentJobCompletedTasks: 5,
      player: {
        ...persisted.player,
        experience: 160,
        currentJobTenure: 30,
        programmingSkills: 60,
        softSkills: 30,
        skills: {
          ...persisted.player.skills,
          specializations: {
            ...persisted.player.skills.specializations,
            frontEnd: 70,
          },
          languages: {
            ...persisted.player.skills.languages,
            html: 70,
            css: 70,
            javaScript: 70,
            typeScript: 70,
          },
          frameworks: {
            ...persisted.player.skills.frameworks,
            react: 70,
            tailwind: 70,
            nextJS: 70,
          },
        },
      },
    };
    const promo = requestPromotion(persisted, () => 0);
    expect(promo.ok && promo.approved).toBe(true);
    if (!promo.ok || !promo.approved) return;
    persisted = promo.state;
    expect(persisted.promotionsEarned).toBe(1);
    expect(persisted.peakSeniority).toBe("Mid-Level");
    expect(persisted.peakSalary).toBe(promo.promotedJob.salary);

    // Conversion offer acceptance also increments promotionsEarned & updates peak metrics
    persisted = {
      ...persisted,
      pendingConversionOffer: {
        fromJobTitle: "Front-End Developer",
        fromSeniorityLevel: "Mid-Level",
        company: "Capital Trust Co.",
        offeredJob: makeJob({
          id: "front_end_dev_senior-legacy_base",
          seniorityLevel: "Senior",
          salary: 1250,
        }),
        salaryRaise: 300,
      },
    };
    const converted = acceptConversionOffer(persisted, () => 0.1);
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    persisted = converted.state;
    expect(persisted.promotionsEarned).toBe(2);
    expect(persisted.peakSeniority).toBe("Senior");
    expect(persisted.peakSalary).toBe(1250);

    // Persistence round-trip preserves all lifecycle fields and Career History survives reset
    const extracted = extractPersistedState(persisted);
    const hydrated = migratePersistedState(extracted, PERSISTENCE_VERSION);
    expect(hydrated.careerGoalId).toBe("climb_to_lead");
    expect(hydrated.runStatus).toBe("active");
    expect(hydrated.totalTasksCompleted).toBe(1);
    expect(hydrated.promotionsEarned).toBe(2);
    expect(hydrated.peakSeniority).toBe("Senior");
    expect(hydrated.peakSalary).toBe(1250);

    const withHistory = {
      ...hydrated,
      careerHistory: [
        buildCareerScorecard(hydrated, "goal_achieved", {
          id: "persisted-run-1",
          completedAt: "2026-08-10T00:00:00.000Z",
        }),
      ],
    };
    const reset = resetCareerRunState(withHistory);
    expect(reset.runStatus).toBe("setup");
    expect(reset.totalTasksCompleted).toBe(0);
    expect(reset.promotionsEarned).toBe(0);
    expect(reset.peakSeniority).toBe("Unemployed");
    expect(reset.peakSalary).toBe(0);
    expect(reset.careerHistory).toHaveLength(1);
    expect(reset.careerHistory[0].id).toBe("persisted-run-1");
  });

  it("triggers early goal_achieved victory via advanceWeek for Financial Freedom and Full-Stack Polyglot", () => {
    // 1. Financial Freedom achieved on salary week
    const moneyRun = createInitialPersistedState({
      playerName: "Saver",
      careerGoalId: "financial_freedom",
      startImmediately: true,
    });
    moneyRun.player.money = 94700;
    moneyRun.currentJob = makeJob({
      seniorityLevel: "Senior",
      salary: 400, // +400 - 40 = +360 -> 95060 >= 95000
      statImpact: { focus: 10, energy: 10 },
    });

    const moneyTick = advanceWeek(moneyRun, () => 0.9);
    expect(moneyTick.state.player.money).toBe(95060);
    expect(moneyTick.state.runStatus).toBe("completed");
    expect(moneyTick.state.activeScorecard?.outcome).toBe("goal_achieved");
    expect(moneyTick.state.activeScorecard?.careerGoalId).toBe(
      "financial_freedom",
    );
    expect(moneyTick.state.careerHistory).toHaveLength(1);

    // 2. Full-Stack Polyglot achieved once both frontEnd and backEnd >= 95
    const polyRun = createInitialPersistedState({
      playerName: "Polyglot",
      careerGoalId: "full_stack_polyglot",
      startImmediately: true,
    });
    polyRun.player.skills.specializations.frontEnd = 95;
    polyRun.player.skills.specializations.backEnd = 95;

    const polyTick = advanceWeek(polyRun, () => 0.9);
    expect(polyTick.state.runStatus).toBe("completed");
    expect(polyTick.state.activeScorecard?.outcome).toBe("goal_achieved");
    expect(polyTick.state.activeScorecard?.careerGoalId).toBe(
      "full_stack_polyglot",
    );
    expect(polyTick.state.careerHistory).toHaveLength(1);
  });
});

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      keys.push(...collectLeafKeys(value as Record<string, unknown>, path));
    } else {
      keys.push(path);
      expect(typeof value).toBe("string");
      expect((value as string).trim().length).toBeGreaterThan(0);
    }
  }
  return keys.sort();
}

describe("career i18n parity", () => {
  it("has complete non-empty English and Spanish key parity in career.json", () => {
    const enKeys = collectLeafKeys(enCareer as Record<string, unknown>);
    const esKeys = collectLeafKeys(esCareer as Record<string, unknown>);
    expect(enKeys).toEqual(esKeys);
    expect(enKeys.length).toBeGreaterThan(30);
  });
});

describe("Career Goal milestone and pace", () => {
  it("names the next milestone per goal and hides it once achieved", () => {
    const lead = createInitialRunState({ careerGoalId: "climb_to_lead", startImmediately: true });
    expect(getCareerGoalMilestone(lead)).toEqual({ kind: "seniority", nextSeniority: "Intern" });

    const money = createInitialRunState({ careerGoalId: "financial_freedom", startImmediately: true });
    money.player.money = 30000;
    expect(getCareerGoalMilestone(money)).toEqual({ kind: "money", amount: 47500 });
    money.player.money = FINANCIAL_FREEDOM_TARGET_MONEY;
    expect(getCareerGoalMilestone(money)).toBeNull();

    const poly = createInitialRunState({ careerGoalId: "full_stack_polyglot", startImmediately: true });
    poly.player.skills.specializations.frontEnd = 40;
    poly.player.skills.specializations.backEnd = 20;
    expect(getCareerGoalMilestone(poly)).toEqual({ kind: "polyglot", track: "backEnd", target: POLYGLOT_TARGET_SKILL });
  });

  it("extrapolates pace linearly and stays silent early or without progress", () => {
    const run = createInitialRunState({ careerGoalId: "financial_freedom", startImmediately: true });
    run.currentWeek = 4;
    run.player.money = 20000;
    expect(estimateGoalWeeksRemaining(run)).toBeNull();
    run.currentWeek = 50;
    run.player.money = 0;
    expect(estimateGoalWeeksRemaining(run)).toBeNull();
    run.player.money = FINANCIAL_FREEDOM_TARGET_MONEY / 2;
    expect(estimateGoalWeeksRemaining(run)).toBe(50);
  });
});

describe("Scorecard v2 fields & Personal Bests per Goal", () => {
  it("stores backgroundId, activeModifiers, minigameStats, and runLog on finalized scorecards", () => {
    const run = createInitialRunState({
      playerName: "Ada",
      careerGoalId: "climb_to_lead",
      startImmediately: true,
    });
    run.backgroundId = "bootcamp_grad";
    run.activeModifiers = ["inflation", "recession"];
    run.minigameStats = {
      rounds: 12,
      grades: { S: 5, A: 4, B: 2, C: 1, F: 0 },
      bestStreak: 6,
    };
    run.runLog = [
      { week: 2, type: "job_started", company: "Boogle", seniority: "Intern", title: "FE Intern" },
      { week: 34, type: "promotion", company: "Boogle", seniority: "Junior", salaryRaise: 120 },
    ];

    const scorecard = buildCareerScorecard(run, "goal_achieved", {
      completedAt: "2026-12-16T00:00:00.000Z",
    });

    expect(scorecard.backgroundId).toBe("bootcamp_grad");
    expect(scorecard.activeModifiers).toEqual(["inflation", "recession"]);
    expect(scorecard.minigameStats).toEqual({
      rounds: 12,
      grades: { S: 5, A: 4, B: 2, C: 1, F: 0 },
      bestStreak: 6,
    });
    expect(scorecard.runLog).toHaveLength(2);
    expect(scorecard.runLog?.[1]).toMatchObject({ week: 34, type: "promotion" });
  });

  it("computes personal bests per Career Goal and handles legacy history entries without optional fields", () => {
    const legacyEntry = {
      id: "legacy-1",
      playerName: "OldPlayer",
      completedAt: "2026-01-01T00:00:00.000Z",
      outcome: "burnout" as const,
      grade: "C" as const,
      weeksPlayed: 45,
      peakSeniority: "Junior",
      netWorth: 1200,
      highestLevel: 3,
      tasksCompleted: 8,
      coursesCompleted: 2,
    };

    const bests = getPersonalBestsByGoal([
      legacyEntry,
      {
        ...legacyEntry,
        id: "run-lead-1",
        careerGoalId: "climb_to_lead",
        outcome: "goal_achieved",
        grade: "A",
        weeksPlayed: 180,
        netWorth: 15000,
      },
      {
        ...legacyEntry,
        id: "run-lead-2",
        careerGoalId: "climb_to_lead",
        outcome: "goal_achieved",
        grade: "S",
        weeksPlayed: 145,
        netWorth: 30000,
      },
      {
        ...legacyEntry,
        id: "run-ff-1",
        careerGoalId: "financial_freedom",
        outcome: "burnout",
        grade: "B",
        weeksPlayed: 90,
        netWorth: 20000,
      },
    ]);

    expect(bests.climb_to_lead).toEqual({
      goalId: "climb_to_lead",
      bestGrade: "S",
      fastestWinWeeks: 145,
      totalRuns: 2,
      victories: 2,
      bestNetWorth: 30000,
    });
    expect(bests.financial_freedom).toEqual({
      goalId: "financial_freedom",
      bestGrade: "B",
      fastestWinWeeks: null,
      totalRuns: 1,
      victories: 0,
      bestNetWorth: 20000,
    });
    expect(bests.full_stack_polyglot).toBeUndefined();
  });
});
