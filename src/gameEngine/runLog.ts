import type { RunLogEntry } from "./interfaces/Persistence";

export const RUN_LOG_MAX_ENTRIES = 60;

export type JobEndedReason = "quit" | "fired" | "contract_ended";
export type WarningKind = "burnout" | "bankruptcy";

export interface JobStartedLogEntry extends RunLogEntry {
  type: "job_started";
  company: string;
  seniority: string;
  title: string;
}

export interface JobEndedLogEntry extends RunLogEntry {
  type: "job_ended";
  company: string;
  seniority: string;
  reason: JobEndedReason;
}

export interface PromotionLogEntry extends RunLogEntry {
  type: "promotion";
  company: string;
  seniority: string;
  salaryRaise: number;
  viaConversion?: boolean;
}

export interface CourseCompletedLogEntry extends RunLogEntry {
  type: "course_completed";
  courseTitle: string;
  courseId?: string;
}

export interface EventChoiceLogEntry extends RunLogEntry {
  type: "event_choice";
  eventId: string;
  choiceId: string;
}

export interface PerkTakenLogEntry extends RunLogEntry {
  type: "perk_taken";
  perkId: string;
  stacks: number;
}

export interface WarningLogEntry extends RunLogEntry {
  type: "warning";
  kind: WarningKind;
}

export type KnownRunLogEntry =
  | JobStartedLogEntry
  | JobEndedLogEntry
  | PromotionLogEntry
  | CourseCompletedLogEntry
  | EventChoiceLogEntry
  | PerkTakenLogEntry
  | WarningLogEntry;

function normalizeWeek(week: number): number {
  return Number.isFinite(week) && week >= 0 ? Math.floor(week) : 0;
}

export function createJobStartedLog(
  week: number,
  params: { company: string; seniority: string; title: string },
): JobStartedLogEntry {
  return {
    week: normalizeWeek(week),
    type: "job_started",
    company: params.company,
    seniority: params.seniority,
    title: params.title,
  };
}

export function createJobEndedLog(
  week: number,
  params: { company: string; seniority: string; reason: JobEndedReason },
): JobEndedLogEntry {
  return {
    week: normalizeWeek(week),
    type: "job_ended",
    company: params.company,
    seniority: params.seniority,
    reason: params.reason,
  };
}

export function createPromotionLog(
  week: number,
  params: {
    company: string;
    seniority: string;
    salaryRaise: number;
    viaConversion?: boolean;
  },
): PromotionLogEntry {
  const entry: PromotionLogEntry = {
    week: normalizeWeek(week),
    type: "promotion",
    company: params.company,
    seniority: params.seniority,
    salaryRaise: params.salaryRaise,
  };
  if (params.viaConversion) {
    entry.viaConversion = true;
  }
  return entry;
}

export function createCourseCompletedLog(
  week: number,
  params: { courseTitle: string; courseId?: string },
): CourseCompletedLogEntry {
  const entry: CourseCompletedLogEntry = {
    week: normalizeWeek(week),
    type: "course_completed",
    courseTitle: params.courseTitle,
  };
  if (params.courseId) {
    entry.courseId = params.courseId;
  }
  return entry;
}

export function createEventChoiceLog(
  week: number,
  params: { eventId: string; choiceId: string },
): EventChoiceLogEntry {
  return {
    week: normalizeWeek(week),
    type: "event_choice",
    eventId: params.eventId,
    choiceId: params.choiceId,
  };
}

export function createPerkTakenLog(
  week: number,
  params: { perkId: string; stacks: number },
): PerkTakenLogEntry {
  return {
    week: normalizeWeek(week),
    type: "perk_taken",
    perkId: params.perkId,
    stacks: Math.max(1, Math.floor(params.stacks)),
  };
}

export function createWarningLog(
  week: number,
  kind: WarningKind,
): WarningLogEntry {
  return {
    week: normalizeWeek(week),
    type: "warning",
    kind,
  };
}

/**
 * Pure helper that appends one or more entries to a run log while enforcing the cap.
 * Keeps the most recent `maxEntries` entries without mutating the input array.
 */
export function appendRunLogEntries(
  runLog: readonly RunLogEntry[] | undefined,
  entries: readonly RunLogEntry[],
  maxEntries: number = RUN_LOG_MAX_ENTRIES,
): RunLogEntry[] {
  const existing = Array.isArray(runLog) ? runLog : [];
  const cap = Math.max(0, Math.floor(maxEntries));
  if (cap === 0) return [];
  const combined = entries.length > 0 ? [...existing, ...entries] : [...existing];
  if (combined.length <= cap) {
    return combined;
  }
  return combined.slice(combined.length - cap);
}

export function appendRunLogEntry(
  runLog: readonly RunLogEntry[] | undefined,
  entry: RunLogEntry,
  maxEntries: number = RUN_LOG_MAX_ENTRIES,
): RunLogEntry[] {
  return appendRunLogEntries(runLog, [entry], maxEntries);
}
