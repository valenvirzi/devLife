import { describe, expect, it } from "vitest";
import { advanceWeek } from "./advanceWeek";
import {
  createInitialPersistedState,
  createInitialRunState,
  resetCareerRunState,
} from "./initialRun";
import type { Job } from "./interfaces/Job";
import type { Task } from "./interfaces/Task";
import {
  PERSISTENCE_VERSION,
  extractPersistedState,
  migratePersistedState,
} from "./persistence";
import {
  MAX_MISSED_TASK_STRIKES,
  MISSED_TASK_FOCUS_PENALTY,
  PROMOTION_COOLDOWN_WEEKS,
  acceptConversionOffer,
  claimJobTaskReward,
  declineConversionOffer,
  evaluatePromotionReadiness,
  requestPromotion,
  workOnJobTask,
  crunchJobTask,
} from "./jobEngine";

function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: "front_end_dev_mid-startup_base",
    title: "Front-End Developer",
    description: "Front-End Developer",
    seniorityLevel: "Mid-Level",
    company: "EchoTech",
    salary: 480,
    salaryModifier: 0.8,
    isRemote: false,
    isBookmarked: false,
    requirements: {
      minExperience: 156,
      minProgrammingSkills: 50,
      specializations: { frontEnd: 60 },
      languages: { html: 60, css: 59, javaScript: 57, typeScript: 57 },
      frameworks: { react: 56, tailwind: 54, nextJS: 54 },
    },
    otherApplicants: 600,
    statImpact: { focus: 15, energy: 15, learningSkills: 10, softSkills: 4 },
    promotions: ["front_end_dev_senior"],
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    name: "Refactor Core Module",
    duration: 2,
    requiredProgress: 75,
    currentProgress: 0,
    costPerProgress: 15,
    rewardExp: 100,
    difficulty: 1,
    ...overrides,
  };
}

describe("workOnJobTask and claimJobTaskReward", () => {
  it("supports aggregated sessions with completion and energy limits", () => {
    const run = createInitialRunState();
    run.currentJob = makeJob();
    run.currentJobTask = makeTask({
      requiredProgress: 100,
      currentProgress: 0,
      costPerProgress: 20,
    });
    run.player.programmingSkills = 20;
    run.player.currentEnergy = 100;

    const capped = workOnJobTask(run, 0, () => 0.9, 10);
    expect(capped.ok).toBe(true);
    if (!capped.ok) return;
    expect(capped.sessionsCompleted).toBe(5);
    expect(capped.progressAdded).toBe(100);
    expect(capped.energySpent).toBe(100);
    expect(capped.isCompleted).toBe(true);
  });

  it("stops a session request when Energy runs out", () => {
    const run = createInitialRunState();
    run.currentJob = makeJob();
    run.currentJobTask = makeTask({
      requiredProgress: 200,
      currentProgress: 0,
      costPerProgress: 20,
    });
    run.player.programmingSkills = 20;
    run.player.currentEnergy = 45;

    const result = workOnJobTask(run, 0, () => 0.9, 10);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.sessionsCompleted).toBe(2);
    expect(result.energySpent).toBe(40);
    expect(result.state.player.currentEnergy).toBe(5);
  });

  it("Crunch aggregates Lucky Break crits across sessions", () => {
    const run = createInitialRunState();
    run.currentJob = makeJob();
    run.currentJobTask = makeTask({
      requiredProgress: 100,
      currentProgress: 0,
      costPerProgress: 20,
    });
    run.player.programmingSkills = 20;
    run.player.currentEnergy = 100;
    run.player.acquiredPerks = ["lucky_break"];

    const result = crunchJobTask(run, 0, () => 0.1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.sessionsCompleted).toBeGreaterThan(0);
    expect(result.critSessions).toBe(result.sessionsCompleted);
    expect(result.wasCritical).toBe(true);
  });
  it("preserves the bonusProgress seam (ADR-0001), deducts energy, and rejects when energy is insufficient", () => {
    const run = createInitialRunState();
    run.currentJob = makeJob();
    run.currentJobTask = makeTask({
      requiredProgress: 75,
      currentProgress: 0,
      costPerProgress: 20,
    });
    run.player.programmingSkills = 15;
    run.player.currentEnergy = 30;

    // First work session with bonusProgress = 12 -> adds 15 + 12 = 27
    const first = workOnJobTask(run, 12);
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect(first.progressAdded).toBe(27);
    expect(first.bonusProgress).toBe(12);
    expect(first.energySpent).toBe(20);
    expect(first.state.player.currentEnergy).toBe(10);
    expect(first.state.currentJobTask?.currentProgress).toBe(27);
    expect(first.isCompleted).toBe(false);

    // Second work session fails with notEnoughEnergy (10 < 20)
    const second = workOnJobTask(first.state, 5);
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error).toBe("notEnoughEnergy");
    }
  });

  it("applies active job learningSkills XP bonus and softSkills growth when claiming a completed Job Task", () => {
    const run = createInitialRunState();
    run.player.level = 1;
    run.player.currentXp = 0;
    run.player.softSkills = 10;
    run.player.learningSkills = 10;
    run.currentJob = makeJob({
      statImpact: { focus: 15, energy: 15, learningSkills: 10, softSkills: 4 },
    });
    run.currentJobTask = makeTask({
      currentProgress: 75,
      requiredProgress: 75,
      rewardExp: 100,
    });

    const claimed = claimJobTaskReward(run, () => 0.1);
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;

    // +10% XP bonus on 100 XP -> 110 XP (Lv1 needs 100 XP -> Lv2 with 10 XP!)
    expect(claimed.baseXp).toBe(100);
    expect(claimed.bonusXp).toBe(10);
    expect(claimed.totalXp).toBe(110);
    expect(claimed.state.player.level).toBe(2);
    expect(claimed.state.player.currentXp).toBe(10);
    // Soft skills grow from job.statImpact.softSkills (4 -> +2)
    expect(claimed.softSkillsGained).toBeGreaterThan(0);
    expect(claimed.state.player.softSkills).toBe(10 + claimed.softSkillsGained);
    // Completed tasks counter increments & replacement task is generated
    expect(claimed.state.currentJobCompletedTasks).toBe(1);
    expect(claimed.state.currentJobTask).not.toBeNull();
    expect(claimed.state.currentJobTask?.currentProgress).toBe(0);
  });

  it("grows programmingSkills and a required stack skill when a Job Task is claimed", () => {
    const run = createInitialRunState();
    run.currentJob = makeJob({
      requirements: {
        minExperience: 0,
        minProgrammingSkills: 10,
        languages: { javaScript: 20 },
        frameworks: { react: 20 },
        specializations: { frontEnd: 20 },
      },
    });
    run.currentJobTask = makeTask({
      difficulty: 3,
      currentProgress: 75,
      requiredProgress: 75,
    });

    const claimed = claimJobTaskReward(run, () => 0);
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;

    expect(claimed.programmingSkillsGained).toBe(1);
    expect(claimed.state.player.programmingSkills).toBe(11);
    expect(claimed.state.player.skills.languages.javaScript).toBe(11);
    expect(claimed.skillsGained).toMatchObject({
      programmingSkills: 1,
      javaScript: 1,
    });
  });
});

describe("weekly job task deadlines, 3-strike firing, and weekly job stat bonuses", () => {
  it("grows the job track every 4 tenure Weeks and adds teamLead for Senior jobs", () => {
    const run = createInitialRunState();
    run.player.currentJobTenure = 3;
    run.currentJob = makeJob({
      seniorityLevel: "Senior",
      requirements: {
        minExperience: 130,
        minProgrammingSkills: 80,
        specializations: { frontEnd: 60, teamLead: 40 },
      },
    });
    run.currentJobTask = makeTask({ duration: 10 });

    const tick = advanceWeek(run, () => 0.1);

    expect(tick.state.player.currentJobTenure).toBe(4);
    expect(tick.state.player.skills.specializations.frontEnd).toBe(11);
    expect(tick.state.player.skills.specializations.teamLead).toBe(11);
    expect(tick.recap.skillsGained).toMatchObject({
      frontEnd: 1,
      teamLead: 1,
    });
  });

  it("ticks down active task deadline, penalizes Focus and replaces task on miss, and fires at 3 strikes while preserving experience", () => {
    let run = createInitialRunState();
    run.player.experience = 20;
    run.player.currentFocus = 90;
    run.player.currentJobTenure = 5;
    run.currentJob = makeJob({
      statImpact: { focus: 10, energy: 10, learningSkills: 0, softSkills: 0 },
    });
    run.currentJobTask = makeTask({
      name: "Urgent Patch",
      duration: 2,
      currentProgress: 10,
      requiredProgress: 75,
    });

    // Week 1: duration ticks from 2 -> 1 (not missed yet)
    let tick = advanceWeek(run, () => 0.1);
    run = tick.state;
    expect(run.currentJobTask?.duration).toBe(1);
    expect(run.currentJobMissedTasks).toBe(0);
    expect(tick.recap.alerts).toEqual([]);

    // Week 2: duration ticks from 1 -> 0 -> Strike 1, Focus penalty, replacement task
    const focusBeforeMiss = run.player.currentFocus;
    tick = advanceWeek(run, () => 0.1);
    run = tick.state;
    expect(run.currentJobMissedTasks).toBe(1);
    expect(run.currentJob).not.toBeNull();
    expect(run.currentJobTask).not.toBeNull();
    expect(run.currentJobTask?.currentProgress).toBe(0);
    // Focus: focusBeforeMiss + 15 recovery - 10 jobStress - 15 missedPenalty
    expect(run.player.currentFocus).toBe(
      focusBeforeMiss + 15 - 10 - MISSED_TASK_FOCUS_PENALTY,
    );
    expect(tick.recap.requiresModal).toBe(true);
    expect(tick.recap.alerts.some((a) => a.id === "task_missed")).toBe(true);

    // Advance to Strike 2, then Strike 3 -> Fired!
    run = {
      ...run,
      currentJobMissedTasks: MAX_MISSED_TASK_STRIKES - 1,
      currentJobTask: makeTask({ duration: 1, currentProgress: 0 }),
    };
    const experienceBeforeFiring = run.player.experience;

    tick = advanceWeek(run, () => 0.1);
    run = tick.state;
    expect(run.currentJob).toBeNull();
    expect(run.currentJobTask).toBeNull();
    expect(run.player.currentJobTenure).toBeUndefined();
    expect(run.currentJobMissedTasks).toBe(0);
    expect(run.currentJobCompletedTasks).toBe(0);
    // Experience is preserved (never wiped on firing)
    expect(run.player.experience).toBeGreaterThanOrEqual(experienceBeforeFiring);
    expect(tick.recap.requiresModal).toBe(true);
    expect(
      tick.recap.alerts.some(
        (a) => a.id === "job_fired" && a.severity === "danger",
      ),
    ).toBe(true);
  });

  it("applies active job learningSkills and softSkills modifiers during weekly progression", () => {
    const run = createInitialRunState();
    run.player.currentXp = 0;
    run.player.learningSkills = 10;
    run.player.softSkills = 10;
    run.player.currentJobTenure = 3; // Next week is tenure 4 (periodic growth boundary)
    run.currentJob = makeJob({
      statImpact: { focus: 10, energy: 10, learningSkills: 5, softSkills: 4 },
    });
    run.currentJobTask = makeTask({ duration: 4 });

    const { state } = advanceWeek(run, () => 0.1);

    // Weekly passive XP from learningSkills > 0
    expect(state.player.currentXp).toBeGreaterThan(0);
    // Periodic growth at 4-week milestone
    expect(state.player.learningSkills).toBeGreaterThan(10);
    expect(state.player.softSkills).toBeGreaterThan(10);
  });
});

describe("fixed-term contracts and Conversion Offers", () => {
  it("presents a Conversion Offer when an Intern (13-week) contract finishes with satisfactory performance and skills, and supports accept/decline", () => {
    const run = createInitialRunState();
    run.player.experience = 12;
    run.player.currentJobTenure = 12; // 1 week left on 13-week contract
    run.currentJobCompletedTasks = 3;
    run.currentJobMissedTasks = 0;
    run.currentJob = makeJob({
      id: "front_end_dev_intern-startup_base",
      title: "Front-End Developer",
      seniorityLevel: "Intern",
      company: "EchoTech",
      salary: 0,
      salaryModifier: 0.8,
      duration: 13,
      promotions: ["front_end_dev_trainee"],
      statImpact: { focus: 2, energy: 2, learningSkills: 7, softSkills: 0 },
    });
    run.currentJobTask = makeTask({ duration: 4 });

    const { state, recap } = advanceWeek(run, () => 0.1);

    // Contract reached 0 -> Conversion Offer to Trainee at EchoTech
    expect(state.currentJob).toBeNull();
    expect(state.player.experience).toBe(13); // Preserved & incremented
    expect(state.pendingConversionOffer).not.toBeNull();
    expect(state.pendingConversionOffer?.offeredJob.seniorityLevel).toBe(
      "trainee",
    );
    expect(state.pendingConversionOffer?.offeredJob.company).toBe("EchoTech");
    expect(state.pendingConversionOffer?.offeredJob.duration).toBe(26);
    expect(
      recap.alerts.some((a) => a.id === "contract_conversion_offer"),
    ).toBe(true);

    // Declining keeps player unemployed while preserving experience
    const declined = declineConversionOffer(state);
    expect(declined.ok).toBe(true);
    if (!declined.ok) return;
    expect(declined.state.pendingConversionOffer).toBeNull();
    expect(declined.state.currentJob).toBeNull();
    expect(declined.state.player.experience).toBe(13);

    // Accepting starts the Trainee role with a fresh task and reset job counters
    const accepted = acceptConversionOffer(state, () => 0.1);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.state.pendingConversionOffer).toBeNull();
    expect(accepted.state.currentJob?.seniorityLevel).toBe("trainee");
    expect(accepted.state.currentJob?.company).toBe("EchoTech");
    expect(accepted.state.currentJobTask).not.toBeNull();
    expect(accepted.state.player.currentJobTenure).toBe(0);
    expect(accepted.state.player.experience).toBe(13);
  });

  it("concludes a Trainee (26-week) contract cleanly without a Conversion Offer when performance or skills are unsatisfactory", () => {
    const run = createInitialRunState();
    run.player.experience = 25;
    run.player.currentJobTenure = 25; // 1 week left on 26-week Trainee contract
    run.currentJobCompletedTasks = 1; // Unsatisfactory (< required 3)
    run.currentJobMissedTasks = 2; // Too many missed tasks
    run.currentJob = makeJob({
      id: "front_end_dev_trainee-startup_base",
      title: "Front-End Developer",
      seniorityLevel: "Trainee",
      company: "EchoTech",
      salary: 120,
      salaryModifier: 0.8,
      duration: 26,
      promotions: ["front_end_dev_jr"],
      statImpact: { focus: 5, energy: 5, learningSkills: 5, softSkills: 0 },
    });
    run.currentJobTask = makeTask({ duration: 4 });

    const { state, recap } = advanceWeek(run, () => 0.1);

    expect(state.currentJob).toBeNull();
    expect(state.currentJobTask).toBeNull();
    expect(state.pendingConversionOffer).toBeNull();
    expect(state.player.experience).toBe(26); // Preserved
    expect(recap.requiresModal).toBe(true);
    expect(recap.alerts.some((a) => a.id === "contract_ended")).toBe(true);
  });
});

describe("evaluatePromotionReadiness and requestPromotion", () => {
  function makePromotionReadyRun() {
    const run = createInitialRunState();
    run.player.experience = 160;
    run.player.currentJobTenure = 30; // Exceeds Junior->Mid minimum tenure (26)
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
    run.currentJobCompletedTasks = 5; // Exceeds Junior->Mid minimum (4)
    run.currentJobMissedTasks = 0;
    run.currentJob = makeJob({
      id: "front_end_dev_jr-legacy_base",
      title: "Front-End Developer",
      seniorityLevel: "Junior",
      company: "Capital Trust Co.",
      salary: 390,
      salaryModifier: 1.3,
      promotions: ["front_end_dev_mid"],
    });
    run.currentJobTask = makeTask({ duration: 3 });
    return run;
  }

  it("scales approval chance with softSkills and tenure", () => {
    const baseRun = makePromotionReadyRun();
    const baseReadiness = evaluatePromotionReadiness(baseRun);
    expect(baseReadiness).not.toBeNull();
    if (!baseReadiness) return;
    expect(baseReadiness.isEligible).toBe(true);

    const higherSoftSkills = evaluatePromotionReadiness({
      ...baseRun,
      player: { ...baseRun.player, softSkills: 70 },
    });
    expect(higherSoftSkills?.approvalChancePercent).toBeGreaterThan(
      baseReadiness.approvalChancePercent,
    );

    const longerTenure = evaluatePromotionReadiness({
      ...baseRun,
      player: { ...baseRun.player, currentJobTenure: 42 },
    });
    expect(longerTenure?.approvalChancePercent).toBeGreaterThan(
      baseReadiness.approvalChancePercent,
    );
  });

  it("promotes into the next tier with an experience-based raise on success and sets a 4-week cooldown on denial", () => {
    const run = makePromotionReadyRun();
    run.availableJobs = [
      makeJob({ id: "front_end_dev_mid-legacy_base", company: "Capital Trust Co." }),
    ];

    // Denial -> 4-week cooldown that blocks immediate retry and ticks down each week
    const denied = requestPromotion(run, () => 0.99);
    expect(denied.ok).toBe(true);
    if (!denied.ok || denied.approved) return;

    expect(denied.cooldownWeeks).toBe(PROMOTION_COOLDOWN_WEEKS);
    expect(denied.state.promotionCooldownWeeks).toBe(4);
    expect(denied.state.currentJob?.seniorityLevel).toBe("Junior");

    const blockedRetry = requestPromotion(denied.state, () => 0);
    expect(blockedRetry.ok).toBe(false);
    if (!blockedRetry.ok) {
      expect(blockedRetry.error).toBe("promotionCooldownActive");
    }

    // Advancing 1 week decrements cooldown 4 -> 3
    const afterOneWeek = advanceWeek(denied.state, () => 0.1).state;
    expect(afterOneWeek.promotionCooldownWeeks).toBe(3);

    // Approval -> Mid-Level at same company with experience-based salary raise
    const approved = requestPromotion(run, () => 0);
    expect(approved.ok).toBe(true);
    if (!approved.ok || !approved.approved) return;

    expect(approved.state.currentJob?.seniorityLevel).toBe("mid");
    expect(approved.state.currentJob?.company).toBe("Capital Trust Co.");
    // Base Mid salary at Capital Trust Co. (600 * 1.3 = 780); experience raise pushes it above 780!
    expect(approved.promotedJob.salary).toBeGreaterThan(780);
    expect(approved.salaryRaise).toBeGreaterThan(0);
    expect(approved.state.player.currentJobTenure).toBe(0);
    expect(approved.state.currentJobCompletedTasks).toBe(0);
    expect(approved.state.currentJobMissedTasks).toBe(0);
    expect(approved.state.promotionCooldownWeeks).toBe(0);
    expect(approved.state.availableJobs).toHaveLength(0); // Removed duplicate offer on board
    expect(approved.state.currentJobTask).not.toBeNull();
  });

  it("persists and resets job strikes, completed tasks, promotion cooldown, and conversion offers cleanly", () => {
    const saved = createInitialPersistedState({ playerName: "Dev" });
    saved.currentJobMissedTasks = 2;
    saved.currentJobCompletedTasks = 5;
    saved.promotionCooldownWeeks = 3;
    saved.pendingConversionOffer = {
      fromJobTitle: "Front-End Developer",
      fromSeniorityLevel: "Intern",
      company: "EchoTech",
      offeredJob: makeJob({ seniorityLevel: "Trainee", duration: 26 }),
      salaryRaise: 120,
    };

    const extracted = extractPersistedState(saved);
    const hydrated = migratePersistedState(extracted, PERSISTENCE_VERSION);
    expect(hydrated.currentJobMissedTasks).toBe(2);
    expect(hydrated.currentJobCompletedTasks).toBe(5);
    expect(hydrated.promotionCooldownWeeks).toBe(3);
    expect(hydrated.pendingConversionOffer?.offeredJob.seniorityLevel).toBe(
      "Trainee",
    );

    const reset = resetCareerRunState(hydrated);
    expect(reset.currentJobMissedTasks).toBe(0);
    expect(reset.currentJobCompletedTasks).toBe(0);
    expect(reset.promotionCooldownWeeks).toBe(0);
    expect(reset.pendingConversionOffer).toBeNull();
  });
});
