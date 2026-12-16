import { describe, expect, it } from "vitest";
import { createInitialRunState } from "./initialRun";
import type { PassiveItem } from "./interfaces/Item";
import type { Job } from "./interfaces/Job";
import { advanceWeek } from "./advanceWeek";
import { FREE_COURSES } from "./coursesGeneration";
import { decompress } from "./decompress";
import { generateFinalProject } from "./finalProjectGeneration";
import {
  MIN_WEEKS_BETWEEN_EVENTS,
  resolveRandomEventChoice,
} from "./randomEvents";

function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: "front_end_dev_jr-echotech",
    title: "Frontend Developer",
    description: "Build UI",
    seniorityLevel: "Junior",
    company: "EchoTech",
    salary: 300,
    salaryModifier: 1,
    isRemote: false,
    isBookmarked: false,
    requirements: { minExperience: 0 },
    otherApplicants: 10,
    statImpact: {
      focus: 10,
      energy: 10,
    },
    ...overrides,
  };
}

describe("advanceWeek", () => {
  it("advances a routine unemployed week: deducts base expenses, recovers vitals clamped to max, increments age/week, resets job search tries", () => {
    const initial = createInitialRunState();
    initial.currentJobSearchTries = 2;
    initial.player.currentEnergy = 70;
    initial.player.currentFocus = 90;

    const { state, recap } = advanceWeek(initial, () => 0.1);

    expect(state.currentWeek).toBe(1);
    expect(state.player.age).toBe(937);
    expect(state.player.money).toBe(210); // 250 - 40
    expect(state.weeklyExpenses).toBe(40);
    expect(state.player.currentEnergy).toBe(85); // 70 + 15
    expect(state.player.currentFocus).toBe(100); // 90 + 15 clamped to 100
    expect(state.player.experience).toBe(0);
    expect(state.player.currentJobTenure).toBeUndefined();
    expect(state.currentJobSearchTries).toBe(0);

    expect(recap).toEqual({
      week: 1,
      salary: 0,
      baseExpenses: 40,
      weeklyUpkeep: 0,
      totalExpenses: 40,
      netCashChange: -40,
      energyDelta: 15,
      focusDelta: 10,
      jobFocusStress: 0,
      expiredOffersCount: 0,
      alerts: [],
      requiresModal: false,
      skillsGained: {},
    });

    // Does not mutate input state
    expect(initial.currentWeek).toBe(0);
    expect(initial.player.money).toBe(250);
    expect(initial.currentJobSearchTries).toBe(2);
  });

  it("applies salary, weekly upkeep, job Focus stress, experience, and tenure when employed", () => {
    const catalog: PassiveItem[] = [
      {
        id: "lifestyle-studio",
        name: "Studio",
        category: "focus",
        itemType: "passive",
        description: "Upkeep item",
        imgSrc: "studio.png",
        cost: 500,
        tier: 2,
        weeklyUpkeep: 60,
        statImpact: {},
      },
    ];

    const initial = createInitialRunState();
    initial.currentJob = makeJob({
      salary: 300,
      statImpact: { focus: 20, energy: 10 },
    });
    initial.player.ownedPassiveItemsIds = ["lifestyle-studio"];
    initial.player.currentFocus = 50;
    initial.player.currentEnergy = 40;
    initial.player.currentJobTenure = 3;
    initial.player.experience = 10;

    const { state, recap } = advanceWeek(initial, () => 0.1, {
      itemsCatalog: catalog,
    });

    // Cash: 250 + 300 - (40 + 60) = 450
    expect(state.player.money).toBe(450);
    expect(state.weeklyExpenses).toBe(100);
    // Focus: 50 + 15 - 20 = 45
    expect(state.player.currentFocus).toBe(45);
    // Energy: 40 + 15 = 55
    expect(state.player.currentEnergy).toBe(55);
    // Experience & tenure incremented
    expect(state.player.experience).toBe(11);
    expect(state.player.currentJobTenure).toBe(4);

    expect(recap.salary).toBe(300);
    expect(recap.baseExpenses).toBe(40);
    expect(recap.weeklyUpkeep).toBe(60);
    expect(recap.totalExpenses).toBe(100);
    expect(recap.netCashChange).toBe(200);
    expect(recap.focusDelta).toBe(-5);
    expect(recap.jobFocusStress).toBe(20);
    expect(recap.energyDelta).toBe(15);
    expect(recap.requiresModal).toBe(false);
    expect(recap.alerts).toEqual([]);
  });

  it("allows cash to go negative without clamping and elevates warning alerts to modal when cash is negative or Focus hits 0", () => {
    const initial = createInitialRunState();
    initial.player.money = 10;
    initial.player.currentFocus = 5;
    initial.currentJob = makeJob({
      salary: 0,
      statImpact: { focus: 25, energy: 10 },
    });

    const { state, recap } = advanceWeek(initial, () => 0.1);

    // Cash: 10 + 0 - 40 = -30 (NOT clamped at 0)
    expect(state.player.money).toBe(-30);
    // Focus: 5 + 15 - 25 = -5 clamped to 0
    expect(state.player.currentFocus).toBe(0);
    expect(recap.focusDelta).toBe(-5);

    expect(recap.requiresModal).toBe(true);
    expect(recap.alerts.map((a) => a.id)).toEqual([
      "focus_depleted",
      "negative_balance",
    ]);
    expect(recap.alerts.every((a) => a.severity === "warning")).toBe(true);
  });

  it("deterministically expires Job Offers via injected rng and honors bookmarked expiration reduction", () => {
    const initial = createInitialRunState();
    initial.player.jobExpirationReductionFactor = 0.2; // Bookmarked keep chance becomes 1.0
    initial.availableJobs = [
      makeJob({ id: "job-bookmarked-1", isBookmarked: true }),
      makeJob({ id: "job-regular-1", isBookmarked: false }),
      makeJob({ id: "job-regular-2", isBookmarked: false }),
    ];

    // Sequence of rolls:
    // 1) bookmarked-1: 0.95 < 1.0 -> kept
    // 2) regular-1: 0.85 < 0.8 -> false (expired)
    // 3) regular-2: 0.50 < 0.8 -> true (kept)
    const rolls = [0.95, 0.85, 0.5];
    let index = 0;
    const rng = () => rolls[index++] ?? 0.5;

    const { state, recap } = advanceWeek(initial, rng);

    expect(state.availableJobs.map((j) => j.id)).toEqual([
      "job-bookmarked-1",
      "job-regular-2",
    ]);
    expect(recap.expiredOffersCount).toBe(1);
    expect(recap.requiresModal).toBe(false);
  });

  it("supports multi-week deterministic progression combined with Decompress recovery", () => {
    let run = createInitialRunState();
    run.currentJob = makeJob({
      salary: 200,
      statImpact: { focus: 25, energy: 10 }, // net focus -10/week
    });
    run.player.currentFocus = 20;
    run.player.currentEnergy = 50;

    // Week 1: Focus 20 + 15 - 25 = 10, Energy 50 + 15 = 65, Money 250 + 200 - 40 = 410
    let tick = advanceWeek(run, () => 0.1);
    run = tick.state;
    expect(run.currentWeek).toBe(1);
    expect(run.player.currentFocus).toBe(10);
    expect(run.player.currentEnergy).toBe(65);
    expect(run.player.money).toBe(410);
    expect(run.player.experience).toBe(1);
    expect(run.player.currentJobTenure).toBe(1);

    // Week 2: Focus 10 + 15 - 25 = 0 (triggers warning modal!), Energy 65 + 15 = 80, Money 570
    tick = advanceWeek(run, () => 0.1);
    run = tick.state;
    expect(run.currentWeek).toBe(2);
    expect(run.player.currentFocus).toBe(0);
    expect(tick.recap.requiresModal).toBe(true);
    expect(tick.recap.alerts.map((a) => a.id)).toEqual(["focus_depleted"]);

    // Player uses Decompress to recover +15 Focus at the cost of 25 Energy
    const decompressed = decompress(run);
    expect(decompressed.ok).toBe(true);
    if (!decompressed.ok) return;
    run = decompressed.state;
    expect(run.player.currentFocus).toBe(15);
    expect(run.player.currentEnergy).toBe(55);

    // Week 3: Focus 15 + 15 - 25 = 5 (back to routine week, no modal!)
    tick = advanceWeek(run, () => 0.1);
    run = tick.state;
    expect(run.currentWeek).toBe(3);
    expect(run.player.currentFocus).toBe(5);
    expect(run.player.currentEnergy).toBe(70);
    expect(run.player.money).toBe(730);
    expect(run.player.experience).toBe(3);
    expect(run.player.currentJobTenure).toBe(3);
    expect(tick.recap.requiresModal).toBe(false);
    expect(tick.recap.alerts).toEqual([]);
  });

  it("triggers Random Events on schedule during advanceWeek and locks advancement until resolved", () => {
    let run = createInitialRunState();
    run.currentJob = makeJob({
      salary: 300,
      statImpact: { focus: 5, energy: 10 },
    });

    // Weeks 1..5 are inside the cooldown window: no Random Event triggers
    for (let week = 1; week < MIN_WEEKS_BETWEEN_EVENTS; week++) {
      const tick = advanceWeek(run, () => 0);
      run = tick.state;
      expect(run.currentWeek).toBe(week);
      expect(run.randomEvents.pendingEvent).toBeNull();
      expect(run.randomEvents.weeksSinceLastEvent).toBe(week);
      expect(tick.recap.triggeredEventId).toBeUndefined();
    }

    // Week 6 with rng = 0 triggers an eligible Random Event
    const triggerTick = advanceWeek(run, () => 0);
    run = triggerTick.state;
    expect(run.currentWeek).toBe(6);
    expect(run.randomEvents.pendingEvent).not.toBeNull();
    expect(triggerTick.recap.triggeredEventId).toBe(
      run.randomEvents.pendingEvent?.eventId,
    );
    expect(run.randomEvents.weeksSinceLastEvent).toBe(0);

    // Attempting to advance Week while pendingEvent is unresolved is locked
    const blockedTick = advanceWeek(run, () => 0);
    expect(blockedTick.state.currentWeek).toBe(6);
    expect(blockedTick.state.player.money).toBe(run.player.money);
    expect(blockedTick.recap.blockedByPendingEvent).toBe(true);
    expect(blockedTick.recap.triggeredEventId).toBe(
      run.randomEvents.pendingEvent?.eventId,
    );

    // Resolving the Random Event unlocks Week advancement
    const resolved = resolveRandomEventChoice(run, "b", () => 0.5);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    run = resolved.state;
    expect(run.randomEvents.pendingEvent).toBeNull();

    const resumedTick = advanceWeek(run, () => 0);
    expect(resumedTick.state.currentWeek).toBe(7);
    expect(resumedTick.recap.blockedByPendingEvent).toBeUndefined();
    expect(resumedTick.state.randomEvents.weeksSinceLastEvent).toBe(1);
  });

  it("combines course expiry penalty, missed job task penalty, focus_depleted alert, and random event roll in one week", () => {
    const run = createInitialRunState();
    const course = Object.values(FREE_COURSES.languagesCourses).flat()[0];
    run.currentWeek = 5;
    run.randomEvents.weeksSinceLastEvent = MIN_WEEKS_BETWEEN_EVENTS - 1;
    run.player.currentFocus = 20; // 20 + 15 recovery - 10 job stress = 25; -10 course expiry = 15; -15 missed task = 0
    run.currentJob = makeJob({
      salary: 250,
      statImpact: { focus: 10, energy: 10 },
    });
    run.currentJobTask = {
      name: "Critical hotfix",
      duration: 1,
      requiredProgress: 100,
      currentProgress: 20,
      costPerProgress: 10,
      rewardExp: 50,
      difficulty: 2,
    };
    run.currentCourse = { ...course, duration: 1 };
    run.currentCourseFinalProject = {
      ...generateFinalProject(course),
      currentProgress: 0,
    };

    const { state, recap } = advanceWeek(run, () => 0);

    // Course expired and cleared (#5)
    expect(state.currentCourse).toBeNull();
    expect(state.currentCourseFinalProject).toBeNull();
    // Missed task recorded (#6)
    expect(state.currentJobMissedTasks).toBe(1);
    // Focus combines recovery - job stress - course expiry - missed task = 0
    expect(state.player.currentFocus).toBe(0);
    expect(recap.focusDelta).toBe(-20);
    // All three alerts present & modal required
    expect(recap.alerts.map((a) => a.id)).toEqual([
      "task_missed",
      "course_expired",
      "focus_depleted",
    ]);
    expect(recap.requiresModal).toBe(true);
    // Random event rolled on post-tick state (#8)
    expect(state.randomEvents.pendingEvent).not.toBeNull();
    expect(recap.triggeredEventId).toBe(
      state.randomEvents.pendingEvent?.eventId,
    );
  });
});
