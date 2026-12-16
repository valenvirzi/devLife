import { describe, expect, it } from "vitest";
import { JOB_TEMPLATES } from "../data/jobs";
import { advanceWeek } from "./advanceWeek";
import {
  COURSE_EXPIRY_FOCUS_PENALTY,
  claimCourseFinalProjectRewards,
  dropCurrentCourse,
  enrollInCourse,
  workOnCourseFinalProject,
  crunchCourseFinalProject,
} from "./courseEngine";
import {
  COURSES,
  FRAMEWORKS,
  FREE_COURSES,
  LANGUAGES,
  SPECIALIZATIONS,
} from "./coursesGeneration";
import { generateFinalProject } from "./finalProjectGeneration";
import { createInitialPlayer, createInitialRunState } from "./initialRun";
import type { Course } from "./interfaces/Course";
import { isCourseAvailable } from "./isCourseAvailable";

function getAllCatalogCourses(): Course[] {
  const buckets = [
    COURSES.languagesCourses,
    COURSES.frameworksCourses,
    COURSES.specializationsCourses,
    FREE_COURSES.languagesCourses,
    FREE_COURSES.frameworksCourses,
    FREE_COURSES.specializationsCourses,
  ];
  return buckets.flatMap((bucket) => Object.values(bucket).flat());
}

describe("v1.0 course catalog, Final Project generation, and Lead career track alignment", () => {
  it("excludes devOps and gameDev from the v1.0 course catalog", () => {
    expect(SPECIALIZATIONS).toEqual(["frontEnd", "backEnd", "teamLead"]);
    expect(SPECIALIZATIONS).not.toContain("devOps");
    expect(SPECIALIZATIONS).not.toContain("gameDev");

    expect(Object.keys(COURSES.specializationsCourses)).toEqual([
      "frontEnd",
      "backEnd",
      "teamLead",
    ]);
    expect(Object.keys(FREE_COURSES.specializationsCourses)).toEqual([
      "frontEnd",
      "backEnd",
      "teamLead",
    ]);
  });

  it("requires teamLead specialization on all Lead-level job templates alongside their stack", () => {
    const leadTemplates = JOB_TEMPLATES.filter(
      (template) => template.seniorityLevel === "lead",
    );
    expect(leadTemplates.length).toBeGreaterThanOrEqual(3);

    for (const template of leadTemplates) {
      expect(template.baseRequirements.specializations.teamLead).toBeGreaterThan(
        0,
      );
      const hasStackSpecialization =
        (template.baseRequirements.specializations.frontEnd ?? 0) > 0 ||
        (template.baseRequirements.specializations.backEnd ?? 0) > 0;
      expect(hasStackSpecialization).toBe(true);
    }

    const nonLeadTemplates = JOB_TEMPLATES.filter(
      (template) => template.seniorityLevel !== "lead",
    );
    for (const template of nonLeadTemplates) {
      expect(template.baseRequirements.specializations.teamLead ?? 0).toBe(0);
    }
  });

  it("maps every available v1.0 course tech to at least one real v1.0 job requirement", () => {
    const requiredSkills = new Set<string>();
    for (const template of JOB_TEMPLATES) {
      for (const [skill, level] of Object.entries(
        template.baseRequirements.languages,
      )) {
        if (level > 0) requiredSkills.add(skill);
      }
      for (const [skill, level] of Object.entries(
        template.baseRequirements.frameworks,
      )) {
        if (level > 0) requiredSkills.add(skill);
      }
      for (const [skill, level] of Object.entries(
        template.baseRequirements.specializations,
      )) {
        if (level > 0) requiredSkills.add(skill);
      }
    }

    const allCourseTechs = [...LANGUAGES, ...FRAMEWORKS, ...SPECIALIZATIONS];
    for (const tech of allCourseTechs) {
      expect(requiredSkills.has(tech)).toBe(true);
    }
  });

  it("generates a valid Final Project for every single course in the catalog (including camelCase tech keys)", () => {
    const allCourses = getAllCatalogCourses();
    expect(allCourses.length).toBeGreaterThan(0);

    const camelCaseTechs = [
      "javaScript",
      "typeScript",
      "nextJS",
      "frontEnd",
      "backEnd",
    ];
    for (const tech of camelCaseTechs) {
      expect(allCourses.some((course) => course.tech === tech)).toBe(true);
    }

    for (const course of allCourses) {
      const project = generateFinalProject(course);
      expect(project.id).toBe(`finalProject-${course.id}`);
      expect(project.title.length).toBeGreaterThan(0);
      expect(project.description.length).toBeGreaterThan(0);
      const projectIndex = Math.min(Math.floor(course.difficulty - 1), 4);
      expect(project.titleKey).toBe(
        `courses:courses.finalProjects.${course.category}.${course.tech}.${projectIndex}.title`,
      );
      expect(project.descriptionKey).toBe(
        `courses:courses.finalProjects.${course.category}.${course.tech}.${projectIndex}.description`,
      );
      expect(project.currentProgress).toBe(0);
      expect(project.requiredProgress).toBe(175 * course.difficulty);
      expect(project.difficulty).toBe(course.difficulty);
    }
  });

  it("unlocks only the matching tech's next difficulty tier without cross-tech substring collisions", () => {
    const player = createInitialPlayer();
    const jsTier1 = FREE_COURSES.languagesCourses.javaScript[0];
    const jsTier2 = FREE_COURSES.languagesCourses.javaScript[1];
    const javaTier2 = FREE_COURSES.languagesCourses.java[1];

    expect(isCourseAvailable(player, jsTier1)).toBe(true);
    expect(isCourseAvailable(player, jsTier2)).toBe(false);
    expect(isCourseAvailable(player, javaTier2)).toBe(false);

    player.completedCoursesIds = [jsTier1.id];
    expect(isCourseAvailable(player, jsTier1)).toBe(false);
    expect(isCourseAvailable(player, jsTier2)).toBe(true);
    expect(isCourseAvailable(player, javaTier2)).toBe(false);
  });
});

describe("enrollInCourse and dropCurrentCourse", () => {
  it("prices the first paid tier for an early-game savings window while keeping free courses free", () => {
    expect(COURSES.languagesCourses.html[0].cost).toBe(500);
    expect(FREE_COURSES.languagesCourses.html[0].cost).toBe(0);
  });

  it("enrolls in a free course at $0 cost and immediately initializes its Final Project with course.duration Weeks remaining", () => {
    const initial = createInitialRunState();
    const course = FREE_COURSES.languagesCourses.javaScript[0];

    const result = enrollInCourse(initial, course);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.costPaid).toBe(0);
    expect(result.state.player.money).toBe(initial.player.money);
    expect(result.state.currentCourse).toEqual(course);
    expect(result.state.currentCourse).not.toBe(course);
    expect(result.state.currentCourse?.duration).toBe(course.duration);
    expect(result.state.currentCourseFinalProject).not.toBeNull();
    expect(result.state.currentCourseFinalProject?.id).toBe(
      `finalProject-${course.id}`,
    );
    expect(result.state.currentCourseFinalProject?.currentProgress).toBe(0);
    expect(result.state.currentCourseFinalProject?.requiredProgress).toBe(
      175 * course.difficulty,
    );

    // Input state is not mutated
    expect(initial.currentCourse).toBeNull();
    expect(initial.currentCourseFinalProject).toBeNull();
  });

  it("deducts cost when enrolling in a paid course and replaces any existing enrollment cleanly", () => {
    const initial = createInitialRunState();
    initial.player.money = 1000;
    const freeCourse = FREE_COURSES.languagesCourses.html[0];
    const paidCourse = COURSES.specializationsCourses.frontEnd[0];

    const first = enrollInCourse(initial, freeCourse);
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const second = enrollInCourse(first.state, paidCourse);
    expect(second.ok).toBe(true);
    if (!second.ok) return;

    expect(second.costPaid).toBe(paidCourse.cost);
    expect(second.state.player.money).toBe(1000 - paidCourse.cost);
    expect(second.state.currentCourse?.id).toBe(paidCourse.id);
    expect(second.state.currentCourse?.duration).toBe(paidCourse.duration);
    expect(second.state.currentCourseFinalProject?.id).toBe(
      `finalProject-${paidCourse.id}`,
    );
  });

  it("rejects enrollment when money is insufficient, course is locked, already completed, or already active", () => {
    const initial = createInitialRunState();
    initial.player.money = 100;

    const paidTier1 = COURSES.languagesCourses.html[0]; // costs 500
    expect(enrollInCourse(initial, paidTier1)).toEqual({
      ok: false,
      error: "notEnoughMoney",
    });

    const lockedTier2 = FREE_COURSES.languagesCourses.html[1];
    expect(enrollInCourse(initial, lockedTier2)).toEqual({
      ok: false,
      error: "courseLocked",
    });

    const completedCourse = FREE_COURSES.languagesCourses.html[0];
    const withCompleted = createInitialRunState();
    withCompleted.player.completedCoursesIds = [completedCourse.id];
    expect(enrollInCourse(withCompleted, completedCourse)).toEqual({
      ok: false,
      error: "courseAlreadyCompleted",
    });

    const enrolled = enrollInCourse(initial, completedCourse);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;
    expect(enrollInCourse(enrolled.state, completedCourse)).toEqual({
      ok: false,
      error: "courseAlreadyEnrolled",
    });
  });

  it("drops an active course without refunding cost and rejects dropping when none is active", () => {
    const initial = createInitialRunState();
    expect(dropCurrentCourse(initial)).toEqual({
      ok: false,
      error: "noActiveCourse",
    });

    initial.player.money = 700;
    const paidCourse = COURSES.frameworksCourses.nextJS[0]; // costs 500
    const enrolled = enrollInCourse(initial, paidCourse);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    const dropped = dropCurrentCourse(enrolled.state);
    expect(dropped.ok).toBe(true);
    if (!dropped.ok) return;

    expect(dropped.droppedCourse.id).toBe(paidCourse.id);
    expect(dropped.state.currentCourse).toBeNull();
    expect(dropped.state.currentCourseFinalProject).toBeNull();
    expect(dropped.state.player.money).toBe(200);
  });
});

describe("workOnCourseFinalProject and claimCourseFinalProjectRewards", () => {
  it("supports aggregated sessions, completion caps, and crit counts", () => {
    const initial = createInitialRunState();
    initial.player.learningSkills = 20;
    initial.player.currentEnergy = 50;
    const course = FREE_COURSES.languagesCourses.typeScript[0];
    const enrolled = enrollInCourse(initial, course);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    const result = workOnCourseFinalProject(
      enrolled.state,
      0,
      () => 0.9,
      10,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.sessionsCompleted).toBeGreaterThan(0);
    expect(result.isCompleted).toBe(true);
    expect(result.progressAdded).toBe(175);
  });

  it("Crunch never exceeds available Energy or project completion", () => {
    const initial = createInitialRunState();
    initial.player.learningSkills = 20;
    initial.player.currentEnergy = 12;
    const course = FREE_COURSES.languagesCourses.typeScript[0];
    const enrolled = enrollInCourse(initial, course);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    const result = crunchCourseFinalProject(enrolled.state, 0, () => 0.9);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.sessionsCompleted).toBe(2);
    expect(result.energySpent).toBe(10);
  });
  it("spends Energy, scales progress with learningSkills, and applies bonusProgress (ADR-0001)", () => {
    const initial = createInitialRunState();
    initial.player.learningSkills = 18;
    const course = FREE_COURSES.languagesCourses.typeScript[0]; // difficulty 1, energy cost 5, requiredProgress 100

    const enrolled = enrollInCourse(initial, course);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    // Session 1: default bonusProgress = 0
    const session1 = workOnCourseFinalProject(enrolled.state);
    expect(session1.ok).toBe(true);
    if (!session1.ok) return;

    expect(session1.energySpent).toBe(course.statImpact.energy);
    expect(session1.progressAdded).toBe(18);
    expect(session1.bonusProgressApplied).toBe(0);
    expect(session1.isCompleted).toBe(false);
    expect(session1.state.player.currentEnergy).toBe(
      100 - course.statImpact.energy,
    );
    expect(session1.state.currentCourseFinalProject?.currentProgress).toBe(18);

    // Session 2: with bonusProgress = 12 (e.g. Perk crit or v1.1+ minigame)
    const session2 = workOnCourseFinalProject(session1.state, 12);
    expect(session2.ok).toBe(true);
    if (!session2.ok) return;

    expect(session2.progressAdded).toBe(30); // 18 + 12
    expect(session2.bonusProgressApplied).toBe(12);
    expect(session2.state.currentCourseFinalProject?.currentProgress).toBe(48);
    expect(session2.state.player.currentEnergy).toBe(
      100 - course.statImpact.energy * 2,
    );

    // Session 3: clamps cleanly at requiredProgress (175)
    const session3 = workOnCourseFinalProject(session2.state, 200);
    expect(session3.ok).toBe(true);
    if (!session3.ok) return;

    expect(session3.isCompleted).toBe(true);
    expect(session3.progressAdded).toBe(127); // 175 - 48
    expect(session3.state.currentCourseFinalProject?.currentProgress).toBe(175);

    // Working again after completion returns finalProjectAlreadyCompleted
    expect(workOnCourseFinalProject(session3.state)).toEqual({
      ok: false,
      error: "finalProjectAlreadyCompleted",
    });
  });

  it("rejects work sessions when Energy is insufficient or no Final Project is active", () => {
    const initial = createInitialRunState();
    expect(workOnCourseFinalProject(initial)).toEqual({
      ok: false,
      error: "noActiveFinalProject",
    });

    const course = FREE_COURSES.languagesCourses.html[0]; // energy cost 5
    const enrolled = enrollInCourse(initial, course);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    const lowEnergyState = {
      ...enrolled.state,
      player: {
        ...enrolled.state.player,
        currentEnergy: course.statImpact.energy - 1,
      },
    };

    expect(workOnCourseFinalProject(lowEnergyState)).toEqual({
      ok: false,
      error: "notEnoughEnergy",
    });
    expect(lowEnergyState.currentCourseFinalProject?.currentProgress).toBe(0);
  });

  it("claims completed Final Project rewards: applies skills, XP, +1 learningSkills, unlocks next tier, and clears active course", () => {
    const initial = createInitialRunState();
    initial.player.money = 1000;
    initial.player.currentXp = 60; // Lv1 needs 100 XP; course gives 50 XP -> levels up to Lv2 with 10 XP!
    const paidTier1 = COURSES.specializationsCourses.teamLead[0]; // +5 teamLead, +50 XP
    const paidTier2 = COURSES.specializationsCourses.teamLead[1];

    expect(isCourseAvailable(initial.player, paidTier2)).toBe(false);

    const enrolled = enrollInCourse(initial, paidTier1);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    // Cannot claim before completing Final Project
    expect(claimCourseFinalProjectRewards(enrolled.state)).toEqual({
      ok: false,
      error: "finalProjectNotCompleted",
    });

    // Complete project using bonusProgress
    const finished = workOnCourseFinalProject(enrolled.state, 190);
    expect(finished.ok).toBe(true);
    if (!finished.ok) return;
    expect(finished.isCompleted).toBe(true);

    const claimed = claimCourseFinalProjectRewards(finished.state);
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;

    expect(claimed.completedCourse.id).toBe(paidTier1.id);
    expect(claimed.rewardExp).toBe(50);
    expect(claimed.learningSkillGain).toBe(1);
    expect(claimed.state.player.skills.specializations.teamLead).toBe(15); // 10 + 5
    expect(claimed.state.player.level).toBe(1);
    expect(claimed.state.player.currentXp).toBe(110);
    expect(claimed.state.player.learningSkills).toBe(11); // 10 + 1
    expect(claimed.state.player.completedCoursesIds).toContain(paidTier1.id);
    expect(claimed.state.currentCourse).toBeNull();
    expect(claimed.state.currentCourseFinalProject).toBeNull();

    // Next difficulty tier is now unlocked
    expect(isCourseAvailable(claimed.state.player, paidTier1)).toBe(false);
    expect(isCourseAvailable(claimed.state.player, paidTier2)).toBe(true);
  });

  it("grants programmingSkills when claiming paid course tier 3 or higher", () => {
    const initial = createInitialRunState();
    initial.player.money = 5000;
    const paidTier1 = COURSES.languagesCourses.javaScript[0];
    const paidTier2 = COURSES.languagesCourses.javaScript[1];
    const paidTier3 = COURSES.languagesCourses.javaScript[2];
    initial.player.completedCoursesIds = [paidTier1.id, paidTier2.id];
    const enrolled = enrollInCourse(initial, paidTier3);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    const finished = workOnCourseFinalProject(enrolled.state, 600);
    expect(finished.ok).toBe(true);
    if (!finished.ok) return;

    const claimed = claimCourseFinalProjectRewards(finished.state);
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;

    expect(claimed.state.player.programmingSkills).toBe(11);
    expect(claimed.skillsGained.programmingSkills).toBe(1);
  });

  it("rejects claiming rewards when there is no active course", () => {
    const initial = createInitialRunState();
    expect(claimCourseFinalProjectRewards(initial)).toEqual({
      ok: false,
      error: "noActiveCourse",
    });
  });
});

describe("advanceWeek course deadline ticking and expiry", () => {
  it("ticks down active course duration by 1 each Week and fails/drops without refund + Focus penalty + WeekRecap warning when reaching 0 incomplete", () => {
    const initial = createInitialRunState();
    initial.player.money = 1000;
    const paidCourse = COURSES.languagesCourses.html[0]; // cost 500, duration 2
    const originalCatalogDuration = paidCourse.duration;

    const enrolled = enrollInCourse(initial, paidCourse);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;
    expect(enrolled.state.player.money).toBe(500);
    expect(enrolled.state.currentCourse?.duration).toBe(2);

    // Week 1: duration 2 -> 1, still active, no alert
    const week1 = advanceWeek(enrolled.state, () => 0.1);
    expect(week1.state.currentCourse?.duration).toBe(1);
    expect(week1.state.currentCourseFinalProject).not.toBeNull();
    expect(week1.recap.alerts).toEqual([]);
    expect(week1.recap.requiresModal).toBe(false);
    // Catalog object untouched
    expect(paidCourse.duration).toBe(originalCatalogDuration);

    // Week 2: duration 1 -> 0 before Final Project completion -> fails/drops without refund!
    // Focus starts at 100, recovers to 100, then takes -10 penalty -> 90
    const week2 = advanceWeek(week1.state, () => 0.1);
    expect(week2.state.currentCourse).toBeNull();
    expect(week2.state.currentCourseFinalProject).toBeNull();
    // Cash: 500 - 40 (week1) - 40 (week2) = 420 (no refund of the course cost)
    expect(week2.state.player.money).toBe(420);
    expect(week2.state.player.currentFocus).toBe(
      100 - COURSE_EXPIRY_FOCUS_PENALTY,
    );
    expect(week2.recap.focusDelta).toBe(-COURSE_EXPIRY_FOCUS_PENALTY);
    expect(week2.recap.requiresModal).toBe(true);
    expect(week2.recap.alerts).toContainEqual({
      id: "course_expired",
      severity: "warning",
      titleKey: "courses:courses.deadlineMissedTitle",
      messageKey: "courses:courses.deadlineMissedMessage",
      params: { focusPenalty: COURSE_EXPIRY_FOCUS_PENALTY },
    });
  });

  it("clamps Focus at 0 and also surfaces focus_depleted when course expiry pushes Focus to 0", () => {
    const initial = createInitialRunState();
    const course = FREE_COURSES.languagesCourses.css[0]; // duration 2
    const enrolled = enrollInCourse(initial, course);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    const almostExpired = {
      ...enrolled.state,
      currentCourse: {
        ...enrolled.state.currentCourse!,
        duration: 1,
      },
      player: {
        ...enrolled.state.player,
        currentFocus: 5,
        focusRecovery: 0,
      },
    };

    const tick = advanceWeek(almostExpired, () => 0.1);
    expect(tick.state.currentCourse).toBeNull();
    expect(tick.state.player.currentFocus).toBe(0);
    expect(tick.recap.requiresModal).toBe(true);
    expect(tick.recap.alerts.map((alert) => alert.id)).toEqual(
      expect.arrayContaining(["course_expired", "focus_depleted"]),
    );
  });

  it("does not fail or drop a course whose Final Project is already complete when the final Week ticks", () => {
    const initial = createInitialRunState();
    const course = FREE_COURSES.languagesCourses.sql[0]; // duration 2
    const enrolled = enrollInCourse(initial, course);
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) return;

    const completed = workOnCourseFinalProject(enrolled.state, 190);
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    expect(completed.isCompleted).toBe(true);

    const week1 = advanceWeek(completed.state, () => 0.1);
    const week2 = advanceWeek(week1.state, () => 0.1);

    expect(week2.state.currentCourse).not.toBeNull();
    expect(week2.state.currentCourse?.duration).toBe(0);
    expect(week2.state.currentCourseFinalProject?.currentProgress).toBe(
      week2.state.currentCourseFinalProject?.requiredProgress,
    );
    expect(week2.state.player.currentFocus).toBe(100);
    expect(week2.recap.alerts).toEqual([]);
    expect(week2.recap.requiresModal).toBe(false);

    // Player can still claim rewards after advancing past the deadline
    const claimed = claimCourseFinalProjectRewards(week2.state);
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;
    expect(claimed.state.player.completedCoursesIds).toContain(course.id);
    expect(claimed.state.currentCourse).toBeNull();
  });
});
