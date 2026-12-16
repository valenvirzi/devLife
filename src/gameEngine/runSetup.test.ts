import { describe, expect, it } from "vitest";
import { advanceWeek } from "./advanceWeek";
import {
  calculateCareerGrade,
  startNewCareer,
} from "./careerLifecycle";
import { enrollInCourse } from "./courseEngine";
import { COURSES } from "./coursesGeneration";
import {
  createInitialPersistedState,
  createInitialRunState,
} from "./initialRun";
import { isCourseAvailable } from "./isCourseAvailable";
import type { Job } from "./interfaces/Job";
import {
  applyToJobOffer,
  calculateJobApplicationOdds,
} from "./jobApplications";
import { lookForJobs } from "./jobsGeneration";
import { getEffectiveJobFocusStress, openPerkDraft } from "./perks";
import {
  BACKGROUNDS,
  CHALLENGE_MODIFIERS,
  getFreeCourseTier,
  isBackgroundUnlocked,
  isModifierUnlocked,
  runModifiers,
} from "./runSetup";
import { buyShopItem } from "./shopEngine";
import { ALL_ITEMS } from "./itemsGeneration";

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
    requirements: { minExperience: 0, minProgrammingSkills: 25 },
    otherApplicants: 10,
    statImpact: { focus: 10, energy: 10 },
    ...overrides,
  };
}

function seededRng(seed = 7) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

const run = (backgroundId: string, activeModifiers: string[] = []) =>
  createInitialRunState({ backgroundId, activeModifiers, startImmediately: true });

describe("Backgrounds", () => {
  it("defines the 6 Backgrounds, 2 unlocked from the start", () => {
    expect(BACKGROUNDS.map((b) => b.id)).toEqual([
      "self-taught",
      "student-hustler",
      "bootcamp-grad",
      "cs-graduate",
      "career-switcher",
      "prodigy",
    ]);
    expect(BACKGROUNDS.filter((b) => b.defaultUnlocked)).toHaveLength(2);
    expect(isBackgroundUnlocked("prodigy", [])).toBe(false);
    expect(isBackgroundUnlocked("prodigy", ["prodigy"])).toBe(true);
    expect(isBackgroundUnlocked("nope", ["nope"])).toBe(false);
  });

  it("Self-Taught keeps the default start", () => {
    const base = createInitialRunState();
    const selfTaught = run("self-taught");
    expect(selfTaught.backgroundId).toBe("self-taught");
    expect(selfTaught.player).toEqual(base.player);
    expect(selfTaught.timedUpkeeps).toEqual([]);
    expect(selfTaught.weeklyExpenses).toBe(40);
  });

  it("Student Hustler: $150, Learning 16 and a free Course tier", () => {
    const state = run("student-hustler");
    expect(state.player.money).toBe(150);
    expect(state.player.learningSkills).toBe(16);
    expect(getFreeCourseTier("student-hustler")).toBe(2);

    const tier2 = COURSES.languagesCourses.javaScript[1];
    expect(isCourseAvailable(state.player, tier2)).toBe(false);
    expect(isCourseAvailable(state.player, tier2, 2)).toBe(true);

    const rich = { ...state, player: { ...state.player, money: 5000 } };
    const enrolled = enrollInCourse(rich, tier2);
    expect(enrolled.ok).toBe(true);
    const locked = enrollInCourse(
      { ...run("self-taught"), player: { ...rich.player } },
      tier2,
    );
    expect(locked.ok).toBe(false);
  });

  it("Bootcamp Grad: front-end start with a 52 Week student loan", () => {
    const state = run("bootcamp-grad");
    expect(state.player.money).toBe(100);
    expect(state.player.skills.specializations.frontEnd).toBe(25);
    expect(state.player.skills.languages.html).toBe(20);
    expect(state.player.skills.languages.css).toBe(20);
    expect(state.player.skills.languages.javaScript).toBe(20);
    expect(state.timedUpkeeps).toEqual([
      { id: "student-loan", amount: 25, weeksLeft: 52 },
    ]);
    expect(state.weeklyExpenses).toBe(65);

    const { state: next, recap } = advanceWeek(state, () => 0.99);
    expect(recap.weeklyUpkeep).toBe(25);
    expect(recap.totalExpenses).toBe(65);
    expect(next.player.money).toBe(35);
    expect(next.timedUpkeeps[0].weeksLeft).toBe(51);
  });

  it("the student loan stops charging once its Weeks are paid", () => {
    const state = run("bootcamp-grad");
    state.timedUpkeeps = [{ id: "student-loan", amount: 25, weeksLeft: 1 }];
    const first = advanceWeek(state, () => 0.99);
    expect(first.recap.weeklyUpkeep).toBe(25);
    expect(first.state.timedUpkeeps).toEqual([]);
    const second = advanceWeek(first.state, () => 0.99);
    expect(second.recap.weeklyUpkeep).toBe(0);
    expect(second.recap.totalExpenses).toBe(40);
  });

  it("CS Graduate: strong back-end skills, $0 and a 78 Week loan", () => {
    const state = run("cs-graduate");
    expect(state.player.money).toBe(0);
    expect(state.player.programmingSkills).toBe(20);
    expect(state.player.skills.specializations.backEnd).toBe(20);
    expect(state.player.skills.languages.sql).toBe(18);
    expect(state.player.skills.languages.java).toBe(18);
    expect(state.player.skills.languages.python).toBe(18);
    expect(state.timedUpkeeps).toEqual([
      { id: "student-loan", amount: 40, weeksLeft: 78 },
    ]);
    const { recap } = advanceWeek(state, () => 0.99);
    expect(recap.weeklyUpkeep).toBe(40);
  });

  it("Career Switcher: soft skills and money, older, slower energy recovery", () => {
    const state = run("career-switcher");
    expect(state.player.softSkills).toBe(30);
    expect(state.player.money).toBe(2000);
    expect(state.player.age).toBe(28 * 52);
    expect(state.player.energyRecovery).toBe(12);
  });

  it("Prodigy: all skills 15, a free Perk Draft at Week 0, less max Focus", () => {
    const state = run("prodigy");
    const { player } = state;
    expect(player.learningSkills).toBe(15);
    expect(player.programmingSkills).toBe(15);
    expect(player.softSkills).toBe(15);
    for (const group of Object.values(player.skills)) {
      for (const value of Object.values(group)) expect(value).toBe(15);
    }
    expect(player.focusMax).toBe(80);
    expect(player.currentFocus).toBe(80);
    expect(player.pendingUpgrades).toBe(1);

    const draft = openPerkDraft(state, seededRng());
    expect(draft.ok).toBe(true);
  });
});

describe("startNewCareer", () => {
  it("applies an unlocked Background and Modifiers to the new run", () => {
    const meta = {
      ...createInitialPersistedState(),
      unlockedBackgrounds: ["prodigy"],
      unlockedModifiers: ["recession"],
    };
    const next = startNewCareer(meta, {
      playerName: "Ada",
      careerGoalId: "climb_to_lead",
      backgroundId: "prodigy",
      activeModifiers: ["inflation", "recession", "recession"],
    });
    expect(next.backgroundId).toBe("prodigy");
    expect(next.activeModifiers).toEqual(["inflation", "recession"]);
    expect(next.player.focusMax).toBe(80);
    expect(next.runStatus).toBe("active");
  });

  it("falls back when the Background or Modifiers are locked", () => {
    const meta = createInitialPersistedState();
    const next = startNewCareer(meta, {
      playerName: "Ada",
      careerGoalId: "climb_to_lead",
      backgroundId: "prodigy",
      activeModifiers: ["no-safety-net", "inflation", "bogus"],
    });
    expect(next.backgroundId).toBe("self-taught");
    expect(next.activeModifiers).toEqual(["inflation"]);
  });

  it("defaults to Self-Taught with no Modifiers", () => {
    const next = startNewCareer(createInitialPersistedState(), {
      playerName: "Ada",
      careerGoalId: "climb_to_lead",
    });
    expect(next.backgroundId).toBe("self-taught");
    expect(next.activeModifiers).toEqual([]);
  });
});

describe("Challenge Modifiers", () => {
  it("defines 4 Modifiers with their score bonus, Inflation unlocked", () => {
    expect(
      CHALLENGE_MODIFIERS.map((m) => [m.id, m.scoreBonus, m.defaultUnlocked]),
    ).toEqual([
      ["inflation", 6, true],
      ["recession", 8, false],
      ["crunch-culture", 8, false],
      ["no-safety-net", 10, false],
    ]);
    expect(isModifierUnlocked("recession", [])).toBe(false);
    expect(isModifierUnlocked("recession", ["recession"])).toBe(true);
  });

  it("runModifiers reads effects and sums score for any source", () => {
    const none = runModifiers([]);
    expect(none.hireChancePenaltyPoints).toBe(0);
    expect(none.jobSearchResultsPenalty).toBe(0);
    expect(none.jobFocusStressMultiplier).toBe(1);
    expect(none.livingExpensesSurcharge(130)).toBe(0);
    expect(none.bankruptcyGraceWeeks).toBeNull();
    expect(none.insolvencyFloor).toBeNull();
    expect(none.scoreBonus).toBe(0);

    const all = runModifiers({
      activeModifiers: ["inflation", "recession", "crunch-culture", "no-safety-net"],
    });
    expect(all.hireChancePenaltyPoints).toBe(15);
    expect(all.jobSearchResultsPenalty).toBe(1);
    expect(all.jobFocusStressMultiplier).toBe(1.3);
    expect(all.bankruptcyGraceWeeks).toBe(1);
    expect(all.insolvencyFloor).toBe(-300);
    expect(all.scoreBonus).toBe(32);
    expect(runModifiers(undefined).scoreBonus).toBe(0);
  });

  it("Recession: -15 points hire chance", () => {
    const job = makeJob();
    const base = createInitialRunState({ startImmediately: true });
    const plain = calculateJobApplicationOdds(base.player, job);
    const hard = calculateJobApplicationOdds(base.player, job, ["recession"]);
    expect(plain.hireChancePercent).toBeGreaterThan(30);
    expect(plain.hireChancePercent - hard.hireChancePercent).toBe(15);

    const withOffer = (modifiers: string[]) => ({
      ...run("self-taught", modifiers),
      availableJobs: [job],
    });
    const applied = applyToJobOffer(withOffer(["recession"]), job.id, () => 0);
    const appliedPlain = applyToJobOffer(withOffer([]), job.id, () => 0);
    expect(applied.ok && appliedPlain.ok).toBe(true);
    if (applied.ok && appliedPlain.ok) {
      expect(appliedPlain.odds.hireChancePercent - applied.odds.hireChancePercent).toBe(15);
    }
  });

  it("Recession: -1 job search result", () => {
    const player = createInitialRunState().player;
    const plain = lookForJobs(player, [], null, seededRng());
    const hard = lookForJobs(player, [], null, seededRng(), ["recession"]);
    expect(plain).toHaveLength(player.maxJobSearchResults);
    expect(hard).toHaveLength(player.maxJobSearchResults - 1);
  });

  it("Crunch Culture: Job Focus stress x1.3 in the Week", () => {
    const plain = { ...run("self-taught"), currentJob: makeJob() };
    const crunch = { ...run("self-taught", ["crunch-culture"]), currentJob: makeJob() };
    expect(getEffectiveJobFocusStress(plain.player, plain.currentJob)).toBe(10);
    expect(
      getEffectiveJobFocusStress(crunch.player, crunch.currentJob, ["crunch-culture"]),
    ).toBe(13);
    expect(advanceWeek(plain, () => 0.99).recap.jobFocusStress).toBe(10);
    expect(advanceWeek(crunch, () => 0.99).recap.jobFocusStress).toBe(13);
  });

  it("Inflation: living expenses +$2 every 13 Weeks", () => {
    const state = run("self-taught", ["inflation"]);
    const early = advanceWeek({ ...state, currentWeek: 11 }, () => 0.99);
    expect(early.recap.baseExpenses).toBe(40);
    const at13 = advanceWeek({ ...state, currentWeek: 12 }, () => 0.99);
    expect(at13.recap.baseExpenses).toBe(42);
    expect(at13.state.weeklyExpenses).toBe(42);
    const at26 = advanceWeek({ ...state, currentWeek: 25 }, () => 0.99);
    expect(at26.recap.baseExpenses).toBe(44);
    const plain = advanceWeek(
      { ...run("self-taught"), currentWeek: 25 },
      () => 0.99,
    );
    expect(plain.recap.baseExpenses).toBe(40);
  });

  it("Inflation shows up in shop expense totals too", () => {
    const item = ALL_ITEMS.find((i) => i.weeklyUpkeep && i.weeklyUpkeep > 0);
    expect(item).toBeDefined();
    const state = {
      ...run("self-taught", ["inflation"]),
      currentWeek: 26,
    };
    state.player.money = 1_000_000;
    const bought = buyShopItem(state, item!);
    expect(bought.ok).toBe(true);
    if (bought.ok) {
      expect(bought.state.weeklyExpenses).toBe(40 + 4 + (item!.weeklyUpkeep ?? 0));
    }
  });

  it("No Safety Net: 1 Week grace instead of 3", () => {
    const hard = run("self-taught", ["no-safety-net"]);
    hard.player.money = 20;
    const plain = run("self-taught");
    plain.player.money = 20;

    const hardResult = advanceWeek(hard, () => 0.99);
    expect(hardResult.recap.careerOutcome).toBe("bankruptcy");
    const plainResult = advanceWeek(plain, () => 0.99);
    expect(plainResult.recap.careerOutcome).toBeUndefined();
    expect(plainResult.state.consecutiveDebtWeeks).toBe(1);
  });

  it("No Safety Net: insolvency floor is -$300", () => {
    const hard = run("self-taught", ["no-safety-net"]);
    hard.player.money = -270;
    const plain = run("self-taught");
    plain.player.money = -270;
    expect(advanceWeek(hard, () => 0.99).recap.careerOutcome).toBe("bankruptcy");
    expect(advanceWeek(plain, () => 0.99).recap.careerOutcome).toBeUndefined();
  });

  it("Modifiers add their bonus to the career score", () => {
    const base = run("self-taught");
    const modded = run("self-taught", ["recession", "no-safety-net"]);
    const a = calculateCareerGrade(base, "career_horizon");
    const b = calculateCareerGrade(modded, "career_horizon");
    expect(b.score - a.score).toBe(18);
  });
});
