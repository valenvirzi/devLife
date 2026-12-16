import { describe, expect, it } from "vitest";
import { advanceWeek } from "./advanceWeek";
import { decompress } from "./decompress";
import { createInitialRunState } from "./initialRun";
import { acceptJobOffer } from "./jobApplications";
import { acceptConversionOffer, claimJobTaskReward } from "./jobEngine";
import { getRunStat } from "./runStats";
import { resolveFocusedSession } from "./minigames/focusedSession";
import { createInitialMetaState } from "./initialRun";
import type { Job } from "./interfaces/Job";
import type { Task } from "./interfaces/Task";

const run = () => createInitialRunState({ startImmediately: true });
const job = (company = "Acme", seniorityLevel = "Intern"): Job => ({
  id: `j-${company}`,
  title: "Dev",
  description: "",
  seniorityLevel,
  company,
  salary: 100,
  salaryModifier: 1,
  isRemote: false,
  otherApplicants: 1,
  requirements: { minExperience: 0, minProgrammingSkills: 0 },
  statImpact: { focus: 1, energy: 1 },
  isBookmarked: false,
  applicationStatus: "offered",
});
const task = (duration: number): Task =>
  ({
    id: "t",
    name: "Task",
    duration,
    currentProgress: 10,
    requiredProgress: 10,
  }) as unknown as Task;

describe("achievement run-stat tracking", () => {
  it("counts Decompress uses", () => {
    const s = run();
    s.player.currentFocus = 10;
    const r = decompress(s);
    expect(r.ok && r.state.stats.decompressCount).toBe(1);
  });

  it("records companies worked once", () => {
    const s = { ...run(), availableJobs: [job("A"), job("A")] };
    s.availableJobs[1] = { ...s.availableJobs[1], id: "second" };
    const r = acceptJobOffer(s, s.availableJobs[0].id);
    expect(r.ok && r.state.stats.companiesWorked).toEqual(["A"]);
  });

  it("counts a final-Week task claim and Rubber Duck tasks", () => {
    const s = {
      ...run(),
      currentJob: job("A", "Junior"),
      currentJobTask: task(1),
    };
    s.player.ownedPassiveItemsIds = ["programming-1-Rubber Duck"];
    const r = claimJobTaskReward(s);
    expect(r.ok && getRunStat(r.state.stats, "finalWeekTasks")).toBe(1);
    expect(r.ok && getRunStat(r.state.stats, "duckTasks")).toBe(1);
    const early = claimJobTaskReward({ ...s, currentJobTask: task(3) });
    expect(early.ok && getRunStat(early.state.stats, "finalWeekTasks")).toBe(0);
  });

  it("counts accepted Conversion Offers", () => {
    const offered = job("A", "Junior");
    const s = {
      ...run(),
      currentJob: job("A", "Intern"),
      pendingConversionOffer: { offeredJob: offered } as never,
    };
    const r = acceptConversionOffer(s);
    expect(r.ok && getRunStat(r.state.stats, "conversions")).toBe(1);
  });

  it("recognises a quick recovery after being fired, but not a slow one", () => {
    const fired = { ...run(), currentWeek: 10 };
    fired.stats = { ...fired.stats, hasBeenFired: 1, firedWeek: 8 };
    const quick = acceptJobOffer({ ...fired, availableJobs: [job("B")] }, "j-B");
    expect(quick.ok && getRunStat(quick.state.stats, "quickRecoveries")).toBe(1);

    const slow = acceptJobOffer(
      { ...fired, currentWeek: 14, availableJobs: [job("B")] },
      "j-B",
    );
    expect(slow.ok && getRunStat(slow.state.stats, "quickRecoveries")).toBe(0);
  });

  it("tracks Intern Weeks and burnout warnings, then a Close Call", () => {
    const intern = { ...run(), currentJob: job("A", "Intern"), currentJobTask: task(5) };
    const week = advanceWeek(intern, () => 0.99);
    expect(getRunStat(week.state.stats, "internWeeks")).toBe(1);

    const burning = run();
    burning.player.currentFocus = 0;
    burning.player.focusRecovery = 0;
    const warned = advanceWeek(burning, () => 0.99).state;
    expect(getRunStat(warned.stats, "burnoutWarnings")).toBe(1);
    const recovered = {
      ...warned,
      player: { ...warned.player, currentFocus: 50, focusRecovery: 15 },
    };
    const cleared = advanceWeek(recovered, () => 0.99).state;
    expect(getRunStat(cleared.stats, "closeCalls")).toBe(1);
  });

  it("counts S grades per minigame and difficulty in meta counters", () => {
    const s = {
      ...run(),
      ...createInitialMetaState(),
      currentJob: job("A", "Junior"),
      currentJobTask: { ...task(5), currentProgress: 0, requiredProgress: 100 },
    };
    s.player.currentEnergy = 100;
    const r = resolveFocusedSession(s, {
      context: "jobTask",
      minigameId: "bugSquash",
      difficulty: 3,
      performance: 1,
    });
    expect(r.ok && r.summary.grade).toBe("S");
    expect(r.ok && r.state.achievements?.counters["gradeS:bugSquash:d3"]).toBe(1);
    expect(r.ok && r.state.achievements?.counters["gradeS:bugSquash"]).toBe(1);
  });
});
