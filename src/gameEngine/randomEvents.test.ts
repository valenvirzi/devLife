import { describe, expect, it } from "vitest";
import enEvents from "../locales/en/events.json";
import esEvents from "../locales/es/events.json";
import { createInitialRunState } from "./initialRun";
import type { Course } from "./interfaces/Course";
import type { FinalProject } from "./interfaces/FinalProject";
import type { Job } from "./interfaces/Job";
import type { RandomEventDefinition } from "./interfaces/RandomEvent";
import type { Task } from "./interfaces/Task";
import {
  MIN_WEEKS_BETWEEN_EVENTS,
  MAX_WEEKS_BETWEEN_EVENTS,
  RANDOM_EVENTS_DECK,
  RECENT_EVENT_HISTORY_SIZE,
  getEligibleRandomEvents,
  getRandomEventById,
  getRandomEventTriggerChance,
  isRandomEventChoiceAvailable,
  resolveRandomEventChoice,
  rollRandomEventForWeek,
  selectWeightedRandomEvent,
} from "./randomEvents";
import { migratePersistedState, PERSISTENCE_VERSION } from "./persistence";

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

function makeCourse(overrides: Partial<Course> = {}): Course {
  return {
    id: "react-1",
    titlePrefix: "Intro to",
    category: "frameworks",
    tech: "react",
    cost: 0,
    duration: 4,
    difficulty: 1,
    statImpact: { energy: 10 },
    skillImpact: { frameworks: { react: 10 } },
    rewardExp: 100,
    ...overrides,
  };
}

describe("RANDOM_EVENTS_DECK", () => {
  it("contains at least 36 distinct dev-life Random Events with unique IDs, chains, rarity, and 2-or-3 choices", () => {
    expect(RANDOM_EVENTS_DECK.length).toBeGreaterThanOrEqual(36);

    const ids = RANDOM_EVENTS_DECK.map((event) => event.id);
    expect(new Set(ids).size).toBe(RANDOM_EVENTS_DECK.length);

    // Core iconic dev-life events from spec
    for (const requiredId of [
      "production_outage",
      "weekend_hackathon",
      "recruiter_cold_dm",
      "open_source_spotlight",
      "burnout_checkin",
      "surprise_laptop_repair",
    ]) {
      expect(getRandomEventById(requiredId)?.id).toBe(requiredId);
    }

    expect(getRandomEventById("non_existent_event")).toBeUndefined();

    let chainFollowUpCount = 0;
    let mysteriousCount = 0;
    let thirdChoiceCount = 0;

    for (const event of RANDOM_EVENTS_DECK) {
      expect(event.choices.length).toBeGreaterThanOrEqual(2);
      expect(event.choices.length).toBeLessThanOrEqual(3);
      expect(event.choices[0].id).toBe("a");
      expect(event.choices[1].id).toBe("b");
      if (event.choices.length === 3) {
        expect(event.choices[2].id).toBe("c");
        thirdChoiceCount += 1;
      }
      if (event.isChainFollowUp) {
        chainFollowUpCount += 1;
      }
      if (event.isMysterious) {
        mysteriousCount += 1;
      }
      expect(event.titleKey).toMatch(/^events:deck\./);
      expect(event.promptKey).toMatch(/^events:deck\./);
    }

    expect(chainFollowUpCount).toBeGreaterThanOrEqual(3);
    expect(mysteriousCount).toBeGreaterThanOrEqual(1);
    expect(thirdChoiceCount).toBeGreaterThanOrEqual(3);
  });
});

describe("getEligibleRandomEvents", () => {
  it("filters out work, course, and low-Focus events when preconditions are not met", () => {
    const unemployed = createInitialRunState();
    const eligibleIds = getEligibleRandomEvents(unemployed).map((e) => e.id);

    expect(eligibleIds.length).toBeGreaterThanOrEqual(8);
    expect(eligibleIds).not.toContain("production_outage");
    expect(eligibleIds).not.toContain("architecture_review");
    expect(eligibleIds).not.toContain("manager_comp_checkin");
    expect(eligibleIds).not.toContain("legacy_spaghetti_module");
    expect(eligibleIds).not.toContain("burnout_checkin");
    expect(eligibleIds).not.toContain("mentor_office_hours");
    expect(eligibleIds).toContain("weekend_hackathon");
    expect(eligibleIds).toContain("recruiter_cold_dm");
  });

  it("includes work, low-Focus, and course events when the player meets their preconditions", () => {
    const state = createInitialRunState();
    state.currentJob = makeJob();
    state.currentCourse = makeCourse();
    state.player.currentFocus = 50;

    const eligibleIds = getEligibleRandomEvents(state).map((e) => e.id);

    expect(eligibleIds).toContain("production_outage");
    expect(eligibleIds).toContain("architecture_review");
    expect(eligibleIds).toContain("manager_comp_checkin");
    expect(eligibleIds).toContain("legacy_spaghetti_module");
    expect(eligibleIds).toContain("burnout_checkin");
    expect(eligibleIds).toContain("mentor_office_hours");
  });

  it("enforces all supported precondition predicates on custom decks", () => {
    const customDeck: RandomEventDefinition[] = [
      {
        id: "unemployed_only",
        category: "career",
        titleKey: "events:deck.a.title",
        promptKey: "events:deck.a.prompt",
        preconditions: { requiresUnemployed: true },
        choices: [
          {
            id: "a",
            labelKey: "a",
            previewKey: "a",
            outcomeKey: "a",
            effects: {},
          },
          {
            id: "b",
            labelKey: "b",
            previewKey: "b",
            outcomeKey: "b",
            effects: {},
          },
        ],
      },
      {
        id: "rich_veteran",
        category: "market",
        titleKey: "events:deck.b.title",
        promptKey: "events:deck.b.prompt",
        preconditions: { minMoney: 1000, minWeek: 10, minExperience: 20 },
        choices: [
          {
            id: "a",
            labelKey: "a",
            previewKey: "a",
            outcomeKey: "a",
            effects: {},
          },
          {
            id: "b",
            labelKey: "b",
            previewKey: "b",
            outcomeKey: "b",
            effects: {},
          },
        ],
      },
    ];

    const rookie = createInitialRunState();
    expect(getEligibleRandomEvents(rookie, customDeck).map((e) => e.id)).toEqual(
      ["unemployed_only"],
    );

    rookie.currentJob = makeJob();
    rookie.player.money = 1200;
    rookie.currentWeek = 12;
    rookie.player.experience = 25;
    expect(getEligibleRandomEvents(rookie, customDeck).map((e) => e.id)).toEqual(
      ["rich_veteran"],
    );
  });
});

function createDeterministicPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe("rollRandomEventForWeek", () => {
  it("enforces the minimum cooldown before triggering and guarantees a trigger by the maximum interval", () => {
    expect(MIN_WEEKS_BETWEEN_EVENTS).toBe(6);
    expect(MAX_WEEKS_BETWEEN_EVENTS).toBe(10);

    for (let w = 0; w < MIN_WEEKS_BETWEEN_EVENTS; w++) {
      expect(getRandomEventTriggerChance(w)).toBe(0);
    }
    expect(getRandomEventTriggerChance(MAX_WEEKS_BETWEEN_EVENTS)).toBe(1);

    let run = createInitialRunState();
    // Weeks 1..5 must never trigger even when rng returns 0
    for (let week = 1; week < MIN_WEEKS_BETWEEN_EVENTS; week++) {
      const rolled = rollRandomEventForWeek(run, week, () => 0);
      expect(rolled.triggeredEvent).toBeNull();
      expect(rolled.randomEvents.weeksSinceLastEvent).toBe(week);
      expect(rolled.randomEvents.pendingEvent).toBeNull();
      run = { ...run, currentWeek: week, randomEvents: rolled.randomEvents };
    }

    // Week 6 with rng = 0 triggers an eligible event and resets counter
    const week6Roll = rollRandomEventForWeek(run, 6, () => 0);
    expect(week6Roll.triggeredEvent).not.toBeNull();
    expect(week6Roll.randomEvents.weeksSinceLastEvent).toBe(0);
    expect(week6Roll.randomEvents.pendingEvent).toEqual({
      eventId: week6Roll.triggeredEvent!.id,
      triggeredWeek: 6,
    });

    // If rolls keep missing (0.9999), week 10 guarantees a trigger
    let droughtRun = createInitialRunState();
    for (let week = 1; week < MAX_WEEKS_BETWEEN_EVENTS; week++) {
      const rolled = rollRandomEventForWeek(droughtRun, week, () => 0.9999);
      expect(rolled.triggeredEvent).toBeNull();
      droughtRun = {
        ...droughtRun,
        currentWeek: week,
        randomEvents: rolled.randomEvents,
      };
    }
    const pityRoll = rollRandomEventForWeek(
      droughtRun,
      MAX_WEEKS_BETWEEN_EVENTS,
      () => 0.9999,
    );
    expect(pityRoll.triggeredEvent).not.toBeNull();
    expect(pityRoll.randomEvents.weeksSinceLastEvent).toBe(0);
  });

  it("maintains an average cadence of 6-10 Weeks across a 520-Week run with zero back-to-back repeats", () => {
    const rng = createDeterministicPrng(42);
    let run = createInitialRunState();
    run.currentJob = makeJob();

    const triggerWeeks: number[] = [];
    const triggeredIds: string[] = [];

    for (let week = 1; week <= 520; week++) {
      const rolled = rollRandomEventForWeek(run, week, rng);
      if (rolled.triggeredEvent) {
        triggerWeeks.push(week);
        triggeredIds.push(rolled.triggeredEvent.id);
        // Simulate player resolving the event before next week
        run = {
          ...run,
          currentWeek: week,
          randomEvents: {
            ...rolled.randomEvents,
            pendingEvent: null,
          },
        };
      } else {
        run = {
          ...run,
          currentWeek: week,
          randomEvents: rolled.randomEvents,
        };
      }
    }

    expect(triggerWeeks.length).toBeGreaterThanOrEqual(52);
    expect(triggerWeeks.length).toBeLessThanOrEqual(86);

    const gaps: number[] = [];
    for (let i = 1; i < triggerWeeks.length; i++) {
      const gap = triggerWeeks[i] - triggerWeeks[i - 1];
      gaps.push(gap);
      expect(gap).toBeGreaterThanOrEqual(MIN_WEEKS_BETWEEN_EVENTS);
      expect(gap).toBeLessThanOrEqual(MAX_WEEKS_BETWEEN_EVENTS);
    }

    const averageCadence =
      gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    expect(averageCadence).toBeGreaterThanOrEqual(6);
    expect(averageCadence).toBeLessThanOrEqual(10);

    // No event repeats within the cooldown history window
    for (let i = 1; i < triggeredIds.length; i++) {
      const recentWindow = triggeredIds.slice(
        Math.max(0, i - RECENT_EVENT_HISTORY_SIZE),
        i,
      );
      expect(recentWindow).not.toContain(triggeredIds[i]);
    }
  });

  it("excludes events in recentEventIds and caps recentEventIds to the history window", () => {
    const run = createInitialRunState();
    run.currentWeek = 40;
    run.currentJob = makeJob({ seniorityLevel: "Mid-Level" });
    run.currentCourse = makeCourse();
    run.player.currentFocus = 50;
    run.player.money = 500;

    const eligible = getEligibleRandomEvents(run);
    expect(eligible.length).toBeGreaterThan(RECENT_EVENT_HISTORY_SIZE);
    const blockedIds = eligible
      .slice(0, RECENT_EVENT_HISTORY_SIZE)
      .map((e) => e.id);

    run.randomEvents = {
      weeksSinceLastEvent: MAX_WEEKS_BETWEEN_EVENTS - 1,
      recentEventIds: blockedIds,
      pendingEvent: null,
    };

    const rolled = rollRandomEventForWeek(run, 41, () => 0);
    expect(rolled.triggeredEvent).not.toBeNull();
    expect(blockedIds).not.toContain(rolled.triggeredEvent!.id);
    expect(rolled.randomEvents.recentEventIds).toHaveLength(
      RECENT_EVENT_HISTORY_SIZE,
    );
    expect(rolled.randomEvents.recentEventIds[0]).toBe(
      rolled.triggeredEvent!.id,
    );
  });

  it("weights rarity selection so common > uncommon > rare", () => {
    const common = getRandomEventById("weekend_hackathon")!;
    const uncommon = getRandomEventById("open_source_spotlight")!;
    const rare = getRandomEventById("manager_comp_checkin")!;
    const candidates = [common, uncommon, rare];

    const counts: Record<string, number> = {
      [common.id]: 0,
      [uncommon.id]: 0,
      [rare.id]: 0,
    };

    const samples = 1000;
    for (let i = 0; i < samples; i++) {
      const picked = selectWeightedRandomEvent(candidates, () => i / samples);
      counts[picked.id] += 1;
    }

    expect(counts[common.id]).toBeGreaterThan(counts[uncommon.id]);
    expect(counts[uncommon.id]).toBeGreaterThan(counts[rare.id]);
    expect(counts[rare.id]).toBeGreaterThan(0);
  });

  it("gates events by stage (maxWeek, maxMoney, minSeniority, maxSeniority) and excludes chain follow-ups from normal rolls", () => {
    const earlyRun = createInitialRunState();
    earlyRun.currentWeek = 5;
    earlyRun.player.money = 200;
    const earlyIds = getEligibleRandomEvents(earlyRun).map((e) => e.id);
    expect(earlyIds).toContain("ramen_budget_week");
    expect(earlyIds).not.toContain("exec_roadmap_pitch");
    expect(earlyIds).not.toContain("chain_side_project_launch");

    const lateRun = createInitialRunState();
    lateRun.currentWeek = 120;
    lateRun.player.money = 5000;
    lateRun.currentJob = makeJob({ seniorityLevel: "Senior" });
    const lateIds = getEligibleRandomEvents(lateRun).map((e) => e.id);
    expect(lateIds).not.toContain("ramen_budget_week");
    expect(lateIds).not.toContain("first_pr_nitpicks");
    expect(lateIds).toContain("exec_roadmap_pitch");
    expect(lateIds).toContain("mentee_promotion_prep");
    expect(lateIds).not.toContain("chain_side_project_launch");
  });

  it("schedules chain follow-up events on choice resolution, fires them when due, and survives save/reload persistence", () => {
    const state = createInitialRunState();
    state.currentWeek = 20;
    state.randomEvents.pendingEvent = {
      eventId: "chain_side_project_spark",
      triggeredWeek: 20,
    };

    const resolved = resolveRandomEventChoice(state, "a", () => 0.5);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;

    expect(resolved.summary.scheduledEventId).toBe("chain_side_project_launch");
    expect(resolved.summary.scheduledDueWeek).toBe(24);
    expect(resolved.state.scheduledEvents).toEqual([
      { eventId: "chain_side_project_launch", dueWeek: 24 },
    ]);

    // Simulate save + reload through persistence migration
    const serialized = JSON.parse(JSON.stringify(resolved.state));
    const reloaded = migratePersistedState(serialized, PERSISTENCE_VERSION);
    expect(reloaded.scheduledEvents).toEqual([
      { eventId: "chain_side_project_launch", dueWeek: 24 },
    ]);

    // Week 23: not due yet
    const week23Roll = rollRandomEventForWeek(reloaded, 23, () => 0.99);
    expect(week23Roll.triggeredEvent).toBeNull();
    expect(week23Roll.scheduledEvents).toHaveLength(1);

    // Week 24: fires automatically and clears from scheduledEvents
    const week24Roll = rollRandomEventForWeek(reloaded, 24, () => 0.99);
    expect(week24Roll.triggeredEvent?.id).toBe("chain_side_project_launch");
    expect(week24Roll.scheduledEvents).toEqual([]);
    expect(week24Roll.randomEvents.pendingEvent).toEqual({
      eventId: "chain_side_project_launch",
      triggeredWeek: 24,
    });
  });

  it("enforces stat requirements on optional third choices", () => {
    const event = getRandomEventById("manager_comp_checkin")!;
    const choiceC = event.choices[2]!;
    expect(choiceC.requirement).toEqual({ stat: "softSkills", min: 40 });

    const state = createInitialRunState();
    state.currentJob = makeJob({ salary: 1000 });
    state.player.softSkills = 20;
    state.randomEvents.pendingEvent = {
      eventId: "manager_comp_checkin",
      triggeredWeek: 30,
    };

    expect(isRandomEventChoiceAvailable(state, choiceC)).toBe(false);
    const lockedResult = resolveRandomEventChoice(state, "c", () => 0.5);
    expect(lockedResult).toEqual({ ok: false, error: "choice_locked" });

    state.player.softSkills = 45;
    expect(isRandomEventChoiceAvailable(state, choiceC)).toBe(true);
    const unlockedResult = resolveRandomEventChoice(state, "c", () => 0.5);
    expect(unlockedResult.ok).toBe(true);
    if (!unlockedResult.ok) return;
    expect(unlockedResult.summary.salaryRaiseAmount).toBe(80);
  });

  it("keeps repeated events at <= 15% at p50 across 200-Week runs", () => {
    const repeatRates: number[] = [];

    for (let runIdx = 0; runIdx < 50; runIdx++) {
      let seed = (runIdx + 1) * 7919;
      const rng = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      const state = createInitialRunState();
      const seenIds: string[] = [];

      for (let week = 1; week <= 200; week++) {
        state.currentWeek = week;
        if (week === 6) {
          state.currentJob = makeJob({ seniorityLevel: "Junior" });
        } else if (week === 40) {
          state.currentJob = makeJob({ seniorityLevel: "Mid-Level" });
          state.player.money = 1000;
        } else if (week === 90) {
          state.currentJob = makeJob({ seniorityLevel: "Senior" });
          state.player.money = 3000;
        }
        state.player.currentFocus = week % 5 === 0 ? 55 : 85;

        const rolled = rollRandomEventForWeek(state, week, rng);
        state.randomEvents = rolled.randomEvents;
        state.scheduledEvents = rolled.scheduledEvents;

        if (rolled.triggeredEvent) {
          seenIds.push(rolled.triggeredEvent.id);
          const resolved = resolveRandomEventChoice(state, "a", rng);
          if (resolved.ok) {
            state.randomEvents = resolved.state.randomEvents;
            state.scheduledEvents = resolved.state.scheduledEvents;
          }
        }
      }

      const uniqueCount = new Set(seenIds).size;
      const repeatRate =
        seenIds.length > 0 ? (seenIds.length - uniqueCount) / seenIds.length : 0;
      repeatRates.push(repeatRate);
    }

    repeatRates.sort((a, b) => a - b);
    const p50 = repeatRates[Math.floor(repeatRates.length / 2)];
    expect(p50).toBeLessThanOrEqual(0.15);
  });
});

describe("resolveRandomEventChoice", () => {
  it("returns an error without mutating state when there is no pending event or the event ID is unknown", () => {
    const empty = createInitialRunState();
    const noPending = resolveRandomEventChoice(empty, "a", () => 0.5);
    expect(noPending).toEqual({ ok: false, error: "no_pending_event" });

    empty.randomEvents.pendingEvent = {
      eventId: "does_not_exist",
      triggeredWeek: 7,
    };
    const unknown = resolveRandomEventChoice(empty, "a", () => 0.5);
    expect(unknown).toEqual({ ok: false, error: "unknown_event" });
  });

  it("applies money, clamped vitals, XP level-ups, and attributes atomically and clears pendingEvent", () => {
    const run = createInitialRunState();
    run.player.money = 100;
    run.player.currentEnergy = 20; // -30 should clamp to 0
    run.player.currentFocus = 95;
    run.player.level = 1;
    run.player.currentXp = 0;
    run.player.pendingUpgrades = 0;
    run.randomEvents.pendingEvent = {
      eventId: "weekend_hackathon",
      triggeredWeek: 8,
    };

    const result = resolveRandomEventChoice(run, "a", () => 0.5);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // weekend_hackathon choice A: -30 Energy, -10 Focus, +180 XP, +2 Programming, +$200
    expect(result.state.player.money).toBe(300);
    expect(result.state.player.currentEnergy).toBe(0); // clamped from -10
    expect(result.state.player.currentFocus).toBe(85);
    expect(result.state.player.programmingSkills).toBe(12);
    // Lv1 -> Lv2 takes 100 XP; remaining 80 XP (< 250 for Lv3)
    expect(result.state.player.level).toBe(2);
    expect(result.state.player.currentXp).toBe(80);
    expect(result.state.player.pendingUpgrades).toBe(1);
    expect(result.state.randomEvents.pendingEvent).toBeNull();

    expect(result.summary.eventId).toBe("weekend_hackathon");
    expect(result.summary.choiceId).toBe("a");
    expect(result.summary.moneyDelta).toBe(200);
    expect(result.summary.energyDelta).toBe(-20); // actual clamped delta
    expect(result.summary.focusDelta).toBe(-10);
    expect(result.summary.expGained).toBe(180);
    expect(result.summary.levelsGained).toBe(1);
    expect(result.summary.programmingSkillsDelta).toBe(2);

    // Input state remains unmutated
    expect(run.player.money).toBe(100);
    expect(run.randomEvents.pendingEvent?.eventId).toBe("weekend_hackathon");
  });

  it("allows cash costs to push balance below zero without clamping cash", () => {
    const run = createInitialRunState();
    run.player.money = 50;
    run.player.currentEnergy = 95;
    run.player.currentFocus = 95;
    run.randomEvents.pendingEvent = {
      eventId: "surprise_laptop_repair",
      triggeredWeek: 9,
    };

    const result = resolveRandomEventChoice(run, "a", () => 0.5);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // surprise_laptop_repair choice A: -$160, +10 Energy (clamped +5), +10 Focus (clamped +5)
    expect(result.state.player.money).toBe(-110);
    expect(result.state.player.currentEnergy).toBe(100);
    expect(result.state.player.currentFocus).toBe(100);
    expect(result.summary.moneyDelta).toBe(-160);
    expect(result.summary.energyDelta).toBe(5);
    expect(result.summary.focusDelta).toBe(5);
  });

  it("applies skillImpact, generates unique deterministic bonus job offers, and resets job search tries", () => {
    const run = createInitialRunState();
    run.currentJobSearchTries = 2;
    run.availableJobs = [makeJob({ id: "front_end_dev_intern-startup_base" })];
    run.randomEvents.pendingEvent = {
      eventId: "recruiter_cold_dm",
      triggeredWeek: 7,
    };

    const dmResult = resolveRandomEventChoice(run, "a", () => 0.25);
    expect(dmResult.ok).toBe(true);
    if (!dmResult.ok) return;

    expect(dmResult.state.currentJobSearchTries).toBe(0);
    expect(dmResult.state.availableJobs).toHaveLength(2);
    const offerIds = dmResult.state.availableJobs.map((j) => j.id);
    expect(new Set(offerIds).size).toBe(2);
    expect(dmResult.summary.bonusJobOffersAdded).toBe(1);
    expect(dmResult.summary.jobSearchTriesReset).toBe(true);
    expect(dmResult.summary.softSkillsDelta).toBe(1);

    // Now resolve open_source_spotlight choice A to verify skillImpact + bonus offer
    const ossState = {
      ...dmResult.state,
      randomEvents: {
        ...dmResult.state.randomEvents,
        pendingEvent: {
          eventId: "open_source_spotlight",
          triggeredWeek: 14,
        },
      },
    };
    const ossResult = resolveRandomEventChoice(ossState, "a", () => 0.4);
    expect(ossResult.ok).toBe(true);
    if (!ossResult.ok) return;

    expect(ossResult.state.player.skills.languages.javaScript).toBe(15);
    expect(ossResult.state.player.skills.languages.typeScript).toBe(15);
    expect(ossResult.summary.skillsGained).toEqual({
      javaScript: 5,
      typeScript: 5,
    });
    expect(ossResult.state.availableJobs).toHaveLength(3);
  });

  it("applies salary raises, task progress bonuses, and course final project bonuses safely", () => {
    // 1) Salary raise on active paid job
    const salaryRun = createInitialRunState();
    salaryRun.currentJob = makeJob({ salary: 400 });
    salaryRun.randomEvents.pendingEvent = {
      eventId: "manager_comp_checkin",
      triggeredWeek: 12,
    };
    const salaryResult = resolveRandomEventChoice(salaryRun, "a", () => 0.5);
    expect(salaryResult.ok).toBe(true);
    if (!salaryResult.ok) return;
    expect(salaryResult.state.currentJob?.salary).toBe(420); // +5% of 400
    expect(salaryResult.summary.salaryRaiseAmount).toBe(20);

    // 2) Task progress bonus capped at requiredProgress
    const task: Task = {
      name: "Fix checkout race condition",
      duration: 2,
      requiredProgress: 75,
      currentProgress: 60,
      costPerProgress: 10,
      rewardExp: 100,
      difficulty: 1,
    };
    const taskRun = createInitialRunState();
    taskRun.currentJob = makeJob();
    taskRun.currentJobTask = task;
    taskRun.randomEvents.pendingEvent = {
      eventId: "production_outage",
      triggeredWeek: 18,
    };
    const taskResult = resolveRandomEventChoice(taskRun, "a", () => 0.5);
    expect(taskResult.ok).toBe(true);
    if (!taskResult.ok) return;
    expect(taskResult.state.currentJobTask?.currentProgress).toBe(75); // 60 + 25 capped at 75
    expect(taskResult.summary.taskProgressAdded).toBe(15);

    // 3) Course final project progress bonus capped at requiredProgress
    const project: FinalProject = {
      id: "proj-1",
      title: "Build a Component Library",
      description: "Final project",
      requiredProgress: 100,
      currentProgress: 30,
      difficulty: 1,
    };
    const courseRun = createInitialRunState();
    courseRun.currentCourse = makeCourse();
    courseRun.currentCourseFinalProject = project;
    courseRun.randomEvents.pendingEvent = {
      eventId: "mentor_office_hours",
      triggeredWeek: 20,
    };
    const courseResult = resolveRandomEventChoice(courseRun, "a", () => 0.5);
    expect(courseResult.ok).toBe(true);
    if (!courseResult.ok) return;
    expect(courseResult.state.currentCourseFinalProject?.currentProgress).toBe(70);
    expect(courseResult.summary.courseProgressAdded).toBe(40);
  });
});

describe("events i18n parity", () => {
  it("provides complete non-empty English and Spanish translations for every deck event and choice", () => {
    const enDeck = enEvents.deck as Record<
      string,
      {
        title: string;
        prompt: string;
        choices: Record<
          "a" | "b",
          { label: string; preview: string; outcome: string }
        >;
      }
    >;
    const esDeck = esEvents.deck as Record<
      string,
      {
        title: string;
        prompt: string;
        choices: Record<
          "a" | "b",
          { label: string; preview: string; outcome: string }
        >;
      }
    >;

    expect(Object.keys(enDeck).sort()).toEqual(Object.keys(esDeck).sort());

    for (const event of RANDOM_EVENTS_DECK) {
      for (const localeDeck of [enDeck, esDeck]) {
        const entry = localeDeck[event.id];
        expect(entry).toBeDefined();
        expect(entry.title.trim().length).toBeGreaterThan(0);
        expect(entry.prompt.trim().length).toBeGreaterThan(0);

        for (const choice of event.choices) {
          const choiceEntry = (
            entry.choices as Record<
              string,
              { label: string; preview: string; outcome: string }
            >
          )[choice.id];
          expect(choiceEntry).toBeDefined();
          expect(choiceEntry.label.trim().length).toBeGreaterThan(0);
          expect(choiceEntry.preview.trim().length).toBeGreaterThan(0);
          expect(choiceEntry.outcome.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
});

