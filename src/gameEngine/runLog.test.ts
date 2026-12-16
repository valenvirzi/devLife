import { describe, expect, it } from "vitest";
import {
  RUN_LOG_MAX_ENTRIES,
  appendRunLogEntries,
  appendRunLogEntry,
  createCourseCompletedLog,
  createEventChoiceLog,
  createJobEndedLog,
  createJobStartedLog,
  createPerkTakenLog,
  createPromotionLog,
  createWarningLog,
} from "./runLog";

describe("runLog pure helpers", () => {
  it("creates typed entries for every key career moment", () => {
    expect(
      createJobStartedLog(4, {
        company: "Boogle",
        seniority: "Junior",
        title: "Frontend Developer",
      }),
    ).toEqual({
      week: 4,
      type: "job_started",
      company: "Boogle",
      seniority: "Junior",
      title: "Frontend Developer",
    });

    expect(
      createJobEndedLog(12, {
        company: "Boogle",
        seniority: "Junior",
        reason: "fired",
      }),
    ).toEqual({
      week: 12,
      type: "job_ended",
      company: "Boogle",
      seniority: "Junior",
      reason: "fired",
    });

    expect(
      createPromotionLog(34, {
        company: "Boogle",
        seniority: "Mid-Level",
        salaryRaise: 120,
      }),
    ).toEqual({
      week: 34,
      type: "promotion",
      company: "Boogle",
      seniority: "Mid-Level",
      salaryRaise: 120,
    });

    expect(
      createPromotionLog(16, {
        company: "StartupX",
        seniority: "Junior",
        salaryRaise: 80,
        viaConversion: true,
      }),
    ).toEqual({
      week: 16,
      type: "promotion",
      company: "StartupX",
      seniority: "Junior",
      salaryRaise: 80,
      viaConversion: true,
    });

    expect(
      createCourseCompletedLog(8, {
        courseTitle: "TypeScript Fundamentals",
        courseId: "course-ts-1",
      }),
    ).toEqual({
      week: 8,
      type: "course_completed",
      courseTitle: "TypeScript Fundamentals",
      courseId: "course-ts-1",
    });

    expect(
      createEventChoiceLog(10, {
        eventId: "hackathon_weekend",
        choiceId: "a",
      }),
    ).toEqual({
      week: 10,
      type: "event_choice",
      eventId: "hackathon_weekend",
      choiceId: "a",
    });

    expect(
      createPerkTakenLog(14, {
        perkId: "deep_work",
        stacks: 2,
      }),
    ).toEqual({
      week: 14,
      type: "perk_taken",
      perkId: "deep_work",
      stacks: 2,
    });

    expect(createWarningLog(20, "burnout")).toEqual({
      week: 20,
      type: "warning",
      kind: "burnout",
    });
  });

  it("normalizes negative or fractional week numbers", () => {
    expect(createWarningLog(-5, "bankruptcy").week).toBe(0);
    expect(createWarningLog(7.9, "burnout").week).toBe(7);
  });

  it("appends entries immutably without mutating the input array", () => {
    const original = [createWarningLog(1, "burnout")];
    const next = appendRunLogEntry(original, createWarningLog(2, "bankruptcy"));

    expect(original).toHaveLength(1);
    expect(next).toHaveLength(2);
    expect(next[1]).toEqual({ week: 2, type: "warning", kind: "bankruptcy" });
  });

  it("enforces the default RUN_LOG_MAX_ENTRIES cap by keeping the newest entries", () => {
    let log = [] as ReturnType<typeof createWarningLog>[];
    for (let week = 1; week <= RUN_LOG_MAX_ENTRIES + 15; week += 1) {
      log = appendRunLogEntry(log, createWarningLog(week, "burnout")) as typeof log;
    }

    expect(log).toHaveLength(RUN_LOG_MAX_ENTRIES);
    expect(log[0].week).toBe(16);
    expect(log[log.length - 1].week).toBe(RUN_LOG_MAX_ENTRIES + 15);
  });

  it("enforces custom caps and handles batch appends and undefined logs", () => {
    const batch = [
      createWarningLog(1, "burnout"),
      createWarningLog(2, "bankruptcy"),
      createWarningLog(3, "burnout"),
    ];
    const capped = appendRunLogEntries(undefined, batch, 2);
    expect(capped).toHaveLength(2);
    expect(capped.map((e) => e.week)).toEqual([2, 3]);
    expect(appendRunLogEntries(capped, [], 0)).toEqual([]);
  });
});
