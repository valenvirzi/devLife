import { describe, expect, it } from "vitest";
import enPerks from "../locales/en/perks.json";
import esPerks from "../locales/es/perks.json";
import { COMPANIES } from "../data/companies";
import { JOB_TEMPLATES } from "../data/jobs";
import { advanceWeek } from "./advanceWeek";
import { createInitialRunState } from "./initialRun";
import { addExpToPlayer } from "./playerExpFunctions";
import { getXpForNextLevel } from "./xpFormulas";
import {
  claimJobTaskReward,
  evaluatePromotionReadiness,
  requestPromotion,
  workOnJobTask,
} from "./jobEngine";
import { calculateJobApplicationOdds } from "./jobApplications";
import { buildJobFromTemplateAndCompany, lookForJobs } from "./jobsGeneration";
import { expireJobOffers } from "./expireJobOffers";
import {
  claimCourseFinalProjectRewards,
  enrollInCourse,
  workOnCourseFinalProject,
} from "./courseEngine";
import { resolveRandomEventChoice } from "./randomEvents";
import {
  PERKS_POOL,
  generatePerkDraft,
  getPerkById,
  openPerkDraft,
  selectPerk,
} from "./perks";
import type { Course } from "./interfaces/Course";
import type { Job } from "./interfaces/Job";

const SAMPLE_JOB: Job = {
  id: "frontend-junior-test",
  title: "Frontend Developer",
  description: "Build web interfaces",
  seniorityLevel: "Junior",
  company: "TestCorp",
  salary: 400,
  salaryModifier: 1,
  isRemote: true,
  isBookmarked: false,
  requirements: {
    minExperience: 0,
    minProgrammingSkills: 10,
    specializations: { frontEnd: 10 },
    languages: { javaScript: 10 },
    frameworks: { react: 10 },
  },
  otherApplicants: 100,
  statImpact: {
    focus: 10,
    energy: 20,
    learningSkills: 0,
    softSkills: 0,
  },
  promotions: [],
};

const SAMPLE_COURSE: Course = {
  id: "javaScript-1",
  titlePrefix: "foundational",
  category: "languages",
  tech: "javaScript",
  cost: 0,
  duration: 4,
  difficulty: 1,
  rewardExp: 120,
  statImpact: {
    energy: 15,
  },
  skillImpact: {
    languages: { javaScript: 5 },
  },
};

describe("XP level-up pendingUpgrades", () => {
  it("increments pendingUpgrades by 1 per level gained, supporting multi-level jumps and preserving existing upgrades", () => {
    const run = createInitialRunState();
    run.player.pendingUpgrades = 2;

    const lv1Need = getXpForNextLevel(1); // 100
    const lv2Need = getXpForNextLevel(2); // 250
    const lv3Need = getXpForNextLevel(3); // 420

    // No level-up
    const partial = addExpToPlayer(run.player, lv1Need - 10);
    expect(partial.level).toBe(1);
    expect(partial.currentXp).toBe(lv1Need - 10);
    expect(partial.pendingUpgrades).toBe(2);

    // Zero or negative XP
    const zero = addExpToPlayer(run.player, 0);
    expect(zero.level).toBe(1);
    expect(zero.currentXp).toBe(0);
    expect(zero.pendingUpgrades).toBe(2);

    // Multi-level jump: 3 levels gained (Lv1 -> Lv4) with 35 XP leftover
    const totalNeeded = lv1Need + lv2Need + lv3Need + 35;
    const multi = addExpToPlayer(run.player, totalNeeded);
    expect(multi.level).toBe(4);
    expect(multi.currentXp).toBe(35);
    expect(multi.pendingUpgrades).toBe(5);
  });

  it("grants pendingUpgrades when leveling up via Job Tasks, Courses, and Random Events", () => {
    // 1. Job Task claim
    const taskRun = createInitialRunState();
    taskRun.currentJob = SAMPLE_JOB;
    taskRun.currentJobTask = {
      name: "Ship feature",
      duration: 2,
      costPerProgress: 10,
      requiredProgress: 10,
      currentProgress: 10,
      rewardExp: 360, // Lv1 (100) + Lv2 (250) = 350 -> Lv3 (+2 upgrades)
      difficulty: 1,
    };
    const taskClaim = claimJobTaskReward(taskRun, () => 0.5);
    expect(taskClaim.ok).toBe(true);
    if (taskClaim.ok) {
      expect(taskClaim.leveledUp).toBe(true);
      expect(taskClaim.state.player.level).toBe(3);
      expect(taskClaim.state.player.pendingUpgrades).toBe(2);
    }

    // 2. Course Final Project claim
    const courseRun = createInitialRunState();
    const enrolled = enrollInCourse(courseRun, SAMPLE_COURSE);
    expect(enrolled.ok).toBe(true);
    if (enrolled.ok && enrolled.state.currentCourseFinalProject) {
      enrolled.state.currentCourseFinalProject.currentProgress =
        enrolled.state.currentCourseFinalProject.requiredProgress;
      const courseClaim = claimCourseFinalProjectRewards(enrolled.state);
      expect(courseClaim.ok).toBe(true);
      if (courseClaim.ok) {
        expect(courseClaim.state.player.level).toBe(2);
        expect(courseClaim.state.player.pendingUpgrades).toBe(1);
      }
    }

    // 3. Random Event choice
    const eventRun = createInitialRunState();
    eventRun.randomEvents.pendingEvent = {
      eventId: "weekend_hackathon", // choice a grants 180 XP -> Lv2
      triggeredWeek: 7,
    };
    const eventResult = resolveRandomEventChoice(eventRun, "a", () => 0.5);
    expect(eventResult.ok).toBe(true);
    if (eventResult.ok) {
      expect(eventResult.state.player.level).toBe(2);
      expect(eventResult.state.player.pendingUpgrades).toBe(1);
    }
  });
});

function createSequenceRng(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
}

describe("Perk pool and deterministic Perk Draft", () => {
  it("contains 15–18 unique Perks spanning all 3 buckets and both Common and Rare tiers", () => {
    expect(PERKS_POOL.length).toBeGreaterThanOrEqual(15);
    expect(PERKS_POOL.length).toBeLessThanOrEqual(18);

    const ids = new Set(PERKS_POOL.map((perk) => perk.id));
    expect(ids.size).toBe(PERKS_POOL.length);

    const buckets = new Set(PERKS_POOL.map((perk) => perk.bucket));
    expect(buckets).toEqual(
      new Set(["vitalsGrowth", "careerMarket", "luckEfficiency"]),
    );

    const rarities = new Set(PERKS_POOL.map((perk) => perk.rarity));
    expect(rarities).toEqual(new Set(["common", "rare"]));

    // Essential named Perks from spec
    expect(getPerkById("lucky_break")?.rarity).toBe("rare");
    expect(getPerkById("negotiator")?.rarity).toBe("rare");
    expect(getPerkById("flow_state")?.rarity).toBe("rare");
  });

  it("draws 3 distinct eligible Perks deterministically and respects stack limits", () => {
    const run = createInitialRunState();
    const draftA = generatePerkDraft(
      run.player,
      createSequenceRng([0.1, 0.45, 0.85]),
    );
    const draftB = generatePerkDraft(
      run.player,
      createSequenceRng([0.1, 0.45, 0.85]),
    );

    expect(draftA).toHaveLength(3);
    expect(new Set(draftA.map((p) => p.id)).size).toBe(3);
    expect(draftA.map((p) => p.id)).toEqual(draftB.map((p) => p.id));

    // Max out all perks except 2
    const remainingIds = ["lucky_break", "negotiator"];
    for (const perk of PERKS_POOL) {
      if (!remainingIds.includes(perk.id)) {
        for (let i = 0; i < perk.maxStacks; i++) {
          run.player.acquiredPerks.push(perk.id);
        }
      }
    }

    const constrainedDraft = generatePerkDraft(
      run.player,
      createSequenceRng([0.2, 0.8]),
    );
    expect(constrainedDraft).toHaveLength(2);
    expect(new Set(constrainedDraft.map((p) => p.id))).toEqual(
      new Set(remainingIds),
    );
  });

  it("opens, persists without rerolling, and applies selected Perks across Vitals & Career Market", () => {
    const run = createInitialRunState();
    expect(run.player.acquiredPerks).toEqual([]);
    expect(run.pendingPerkDraft).toBeNull();

    // Cannot open with 0 pendingUpgrades
    expect(openPerkDraft(run, () => 0.1)).toEqual({
      ok: false,
      error: "noPendingUpgrades",
    });

    run.player.pendingUpgrades = 2;
    const opened = openPerkDraft(run, createSequenceRng([0.05, 0.5, 0.9]));
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;

    expect(opened.draft).toHaveLength(3);
    expect(opened.state.pendingPerkDraft).toEqual(
      opened.draft.map((p) => p.id),
    );

    // Reopening reuses the exact persisted draft instead of rerolling
    const reopened = openPerkDraft(
      opened.state,
      createSequenceRng([0.99, 0.01, 0.5]),
    );
    expect(reopened.ok).toBe(true);
    if (reopened.ok) {
      expect(reopened.draft.map((p) => p.id)).toEqual(
        opened.draft.map((p) => p.id),
      );
    }

    // Reject selecting a perk not in the active draft
    const notInDraft = PERKS_POOL.find(
      (p) => !opened.state.pendingPerkDraft?.includes(p.id),
    );
    if (notInDraft) {
      expect(selectPerk(opened.state, notInDraft.id)).toEqual({
        ok: false,
        error: "perkNotInDraft",
      });
    }

    // Apply a Vitals & Growth perk (deep_reserves) and a Career Market perk (headhunter_magnet)
    const vitalsState = {
      ...run,
      pendingPerkDraft: ["deep_reserves", "relentless_hunter", "lucky_break"],
    };
    const afterVitals = selectPerk(vitalsState, "deep_reserves");
    expect(afterVitals.ok).toBe(true);
    if (!afterVitals.ok) return;

    expect(afterVitals.state.player.energyMax).toBe(115);
    expect(afterVitals.state.player.currentEnergy).toBe(115);
    expect(afterVitals.state.player.acquiredPerks).toEqual(["deep_reserves"]);
    expect(afterVitals.state.player.pendingUpgrades).toBe(1);
    expect(afterVitals.state.pendingPerkDraft).toBeNull();

    // Apply a Career Market perk activating dormant job-search stats
    const marketState = {
      ...afterVitals.state,
      pendingPerkDraft: [
        "headhunter_magnet",
        "organized_tracker",
        "recruiter_rapport",
      ],
    };
    const afterMarket = selectPerk(marketState, "headhunter_magnet");
    expect(afterMarket.ok).toBe(true);
    if (!afterMarket.ok) return;

    expect(afterMarket.state.player.maxJobSearchTries).toBe(3);
    expect(afterMarket.state.player.maxJobSearchResults).toBe(4);
    expect(afterMarket.state.player.goodFitChance).toBeCloseTo(0.45, 5);
    expect(afterMarket.state.player.acquiredPerks).toEqual([
      "deep_reserves",
      "headhunter_magnet",
    ]);
    expect(afterMarket.state.player.pendingUpgrades).toBe(0);
    expect(afterMarket.state.pendingPerkDraft).toBeNull();

    // Cannot select another perk when pendingUpgrades is 0
    expect(selectPerk(afterMarket.state, "deep_reserves")).toEqual({
      ok: false,
      error: "noPendingUpgrades",
    });
  });
});

describe("Perk mechanical effects across game systems", () => {
  it("applies Lucky Break critical 2x progress via bonusProgress seam on Job Tasks and Course Final Projects", () => {
    // Job Task with Lucky Break (20% crit chance)
    const taskRun = createInitialRunState();
    taskRun.player.programmingSkills = 15;
    taskRun.player.acquiredPerks = ["lucky_break"];
    taskRun.currentJob = SAMPLE_JOB;
    taskRun.currentJobTask = {
      name: "Refactor engine",
      duration: 3,
      costPerProgress: 20,
      requiredProgress: 100,
      currentProgress: 0,
      rewardExp: 100,
      difficulty: 2,
    };

    // Roll 0.1 < 0.2 -> Critical Burst! Base 15 + 15 critBonus + 5 caller bonus = 35
    const critTask = workOnJobTask(taskRun, 5, () => 0.1);
    expect(critTask.ok).toBe(true);
    if (critTask.ok) {
      expect(critTask.wasCritical).toBe(true);
      expect(critTask.critBonus).toBe(15);
      expect(critTask.bonusProgress).toBe(20); // 5 explicit + 15 crit
      expect(critTask.progressAdded).toBe(35);
    }

    // Roll 0.5 >= 0.2 -> Normal work session
    const normalTask = workOnJobTask(taskRun, 5, () => 0.5);
    expect(normalTask.ok).toBe(true);
    if (normalTask.ok) {
      expect(normalTask.wasCritical).toBe(false);
      expect(normalTask.critBonus).toBe(0);
      expect(normalTask.bonusProgress).toBe(5);
      expect(normalTask.progressAdded).toBe(20);
    }

    // Course Final Project with Lucky Break
    const courseRun = createInitialRunState();
    courseRun.player.learningSkills = 12;
    courseRun.player.acquiredPerks = ["lucky_break"];
    const enrolled = enrollInCourse(courseRun, SAMPLE_COURSE);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    const critProject = workOnCourseFinalProject(enrolled.state, 0, () => 0.05);
    expect(critProject.ok).toBe(true);
    if (critProject.ok) {
      expect(critProject.wasCritical).toBe(true);
      expect(critProject.critBonus).toBe(12);
      expect(critProject.bonusProgressApplied).toBe(12);
      expect(critProject.progressAdded).toBe(24);
    }
  });

  it("applies Flow State energy cost reduction on Job Tasks and Course Final Projects with a safe floor", () => {
    const taskRun = createInitialRunState();
    taskRun.player.acquiredPerks = ["flow_state"]; // -4 Energy
    taskRun.currentJob = SAMPLE_JOB;
    const flowTask = {
      name: "Optimize query",
      duration: 2,
      costPerProgress: 12,
      requiredProgress: 100,
      currentProgress: 0,
      rewardExp: 50,
      difficulty: 1,
    };
    taskRun.currentJobTask = flowTask;

    const taskWork = workOnJobTask(taskRun, 0, () => 0.9);
    expect(taskWork.ok).toBe(true);
    if (taskWork.ok) {
      expect(taskWork.energySpent).toBe(8); // 12 - 4
      expect(taskWork.state.player.currentEnergy).toBe(92);
    }

    // 2 stacks (-8 Energy) on 10-cost task clamps to floor of 5
    const floorRun = createInitialRunState();
    floorRun.player.acquiredPerks = ["flow_state", "flow_state"];
    floorRun.currentJob = SAMPLE_JOB;
    floorRun.currentJobTask = {
      ...flowTask,
      costPerProgress: 10,
    };
    const floorWork = workOnJobTask(floorRun, 0, () => 0.9);
    expect(floorWork.ok).toBe(true);
    if (floorWork.ok) {
      expect(floorWork.energySpent).toBe(5);
    }

    // Course Final Project energy cost reduction (base 15 -> 11)
    const courseRun = createInitialRunState();
    courseRun.player.acquiredPerks = ["flow_state"];
    const enrolled = enrollInCourse(courseRun, SAMPLE_COURSE);
    expect(enrolled.ok).toBe(true);
    if (enrolled.ok) {
      const projectWork = workOnCourseFinalProject(enrolled.state, 0, () => 0.9);
      expect(projectWork.ok).toBe(true);
      if (projectWork.ok) {
        expect(projectWork.energySpent).toBe(11);
      }
    }
  });

  it("applies Negotiator bonus to Job Offer hire chance and Promotion approval odds", () => {
    const baseRun = createInitialRunState();
    const negotiatorRun = createInitialRunState();
    // Experience gates the market (C4): enough to be a real candidate.
    baseRun.player.experience = 26;
    negotiatorRun.player.experience = 26;
    negotiatorRun.player.acquiredPerks = ["negotiator"];

    const harderJob: Job = {
      ...SAMPLE_JOB,
      id: "frontend-mid-test",
      seniorityLevel: "Mid-Level",
      otherApplicants: 400,
      requirements: {
        minExperience: 26,
        minProgrammingSkills: 20,
        specializations: { frontEnd: 30 },
        languages: { javaScript: 30 },
        frameworks: { react: 30 },
      },
    };

    const baseOdds = calculateJobApplicationOdds(baseRun.player, harderJob);
    const negOdds = calculateJobApplicationOdds(
      negotiatorRun.player,
      harderJob,
    );
    expect(negOdds.hireChancePercent).toBe(baseOdds.hireChancePercent + 10);

    // Promotion readiness & approval roll using a real Junior template
    const juniorTemplate = JOB_TEMPLATES.find(
      (tpl) => tpl.seniorityLevel === "jr" && tpl.basePromotions.length > 0,
    );
    expect(juniorTemplate).toBeDefined();
    if (!juniorTemplate) return;

    const promoJob = buildJobFromTemplateAndCompany(
      juniorTemplate,
      COMPANIES[0],
      true,
    );
    const promoBase = createInitialRunState();
    promoBase.currentJob = promoJob;
    promoBase.player.currentJobTenure = 30;
    promoBase.currentJobCompletedTasks = 5;
    promoBase.player.programmingSkills = 60;
    promoBase.player.experience = 80;
    for (const key of Object.keys(promoBase.player.skills.specializations)) {
      promoBase.player.skills.specializations[key] = 80;
    }
    for (const key of Object.keys(promoBase.player.skills.languages)) {
      promoBase.player.skills.languages[key] = 80;
    }
    for (const key of Object.keys(promoBase.player.skills.frameworks)) {
      promoBase.player.skills.frameworks[key] = 80;
    }

    const promoNeg = {
      ...promoBase,
      player: {
        ...promoBase.player,
        acquiredPerks: ["negotiator"],
      },
    };

    const baseReadiness = evaluatePromotionReadiness(promoBase);
    const negReadiness = evaluatePromotionReadiness(promoNeg);
    expect(baseReadiness).not.toBeNull();
    expect(negReadiness).not.toBeNull();
    if (baseReadiness && negReadiness) {
      expect(negReadiness.approvalChancePercent).toBe(
        Math.min(95, baseReadiness.approvalChancePercent + 12),
      );

      // Roll strictly between base and negotiator thresholds -> fails without perk, succeeds with perk
      const borderlineRoll = (baseReadiness.approvalChancePercent + 4) / 100;
      const baseAttempt = requestPromotion(promoBase, () => borderlineRoll);
      const negAttempt = requestPromotion(promoNeg, () => borderlineRoll);
      expect(baseAttempt.ok && !baseAttempt.approved).toBe(true);
      expect(negAttempt.ok && negAttempt.approved).toBe(true);
    }
  });

  it("activates Career Market Perks in job searches and bookmarked offer retention", () => {
    const run = createInitialRunState();
    run.player.pendingUpgrades = 2;

    const afterWideNet = selectPerk(
      { ...run, pendingPerkDraft: ["wide_net", "iron_will", "lucky_break"] },
      "wide_net",
    );
    expect(afterWideNet.ok).toBe(true);
    if (!afterWideNet.ok) return;

    const offers = lookForJobs(afterWideNet.state.player, [], null, () => 0.5);
    expect(offers).toHaveLength(4); // base 3 + 1 from wide_net

    const afterRapport = selectPerk(
      {
        ...afterWideNet.state,
        pendingPerkDraft: ["recruiter_rapport", "iron_will", "lucky_break"],
      },
      "recruiter_rapport",
    );
    expect(afterRapport.ok).toBe(true);
    if (!afterRapport.ok) return;

    const bookmarkedOffer: Job = { ...SAMPLE_JOB, isBookmarked: true };
    // At roll 0.85: base 0.80 expires it, but recruiter_rapport (0.90) keeps it!
    expect(expireJobOffers(run.player, [bookmarkedOffer], () => 0.85)).toHaveLength(
      0,
    );
    expect(
      expireJobOffers(afterRapport.state.player, [bookmarkedOffer], () => 0.85),
    ).toHaveLength(1);
  });

  it("applies Salary Savvy, Stress Buffer, and Polymath Mind XP boost across weekly ticks and rewards", () => {
    const run = createInitialRunState();
    run.currentJob = {
      ...SAMPLE_JOB,
      salary: 500,
      statImpact: {
        focus: 12,
        energy: 20,
        learningSkills: 0,
        softSkills: 0,
      },
    };
    run.player.currentFocus = 50;
    run.player.acquiredPerks = ["salary_savvy", "stress_buffer", "polymath_mind"];

    const { recap } = advanceWeek(run, () => 0.99);
    // Salary: 500 * 1.08 = 540
    expect(recap.salary).toBe(540);
    // Stress: 12 - 3 = 9
    expect(recap.jobFocusStress).toBe(9);

    // XP bonus (+15% from polymath_mind) on Job Task reward
    run.currentJobTask = {
      name: "Document API",
      duration: 2,
      costPerProgress: 10,
      requiredProgress: 10,
      currentProgress: 10,
      rewardExp: 100,
      difficulty: 1,
    };
    const claim = claimJobTaskReward(run, () => 0.5);
    expect(claim.ok).toBe(true);
    if (claim.ok) {
      expect(claim.totalXp).toBe(115);
    }

    // XP bonus (+15% from polymath_mind) on Course reward
    const enrolled = enrollInCourse(run, SAMPLE_COURSE);
    expect(enrolled.ok).toBe(true);
    if (enrolled.ok && enrolled.state.currentCourseFinalProject) {
      enrolled.state.currentCourseFinalProject.currentProgress =
        enrolled.state.currentCourseFinalProject.requiredProgress;
      const courseClaim = claimCourseFinalProjectRewards(enrolled.state);
      expect(courseClaim.ok).toBe(true);
      if (courseClaim.ok) {
        expect(courseClaim.rewardExp).toBe(138); // round(120 * 1.15)
      }
    }
  });

  it("has complete EN and ES translation parity for every Perk in PERKS_POOL", () => {
    const enPool = enPerks.pool as Record<
      string,
      { name: string; description: string; effectSummary: string }
    >;
    const esPool = esPerks.pool as Record<
      string,
      { name: string; description: string; effectSummary: string }
    >;

    for (const perk of PERKS_POOL) {
      expect(enPool[perk.id]?.name.trim().length).toBeGreaterThan(0);
      expect(enPool[perk.id]?.description.trim().length).toBeGreaterThan(0);
      expect(enPool[perk.id]?.effectSummary.trim().length).toBeGreaterThan(0);

      expect(esPool[perk.id]?.name.trim().length).toBeGreaterThan(0);
      expect(esPool[perk.id]?.description.trim().length).toBeGreaterThan(0);
      expect(esPool[perk.id]?.effectSummary.trim().length).toBeGreaterThan(0);
    }

    expect(Object.keys(enPool).sort()).toEqual(Object.keys(esPool).sort());
  });
});
