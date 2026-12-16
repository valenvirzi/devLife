import { describe, expect, it } from "vitest";
import { createInitialRunState, type CareerRunState } from "./initialRun";
import type { Job } from "./interfaces/Job";
import type { OnboardingState } from "./interfaces/Persistence";
import {
  completeOnboardingStep,
  dismissOnboardingHint,
  getAutoCompletedSteps,
  isCoreSequenceDone,
  nextOnboardingStep,
  replayOnboarding,
  skipOnboarding,
  type OnboardingStepId,
} from "./onboarding";

const fresh = (): OnboardingState => replayOnboarding();

function run(overrides: Partial<CareerRunState> = {}): CareerRunState {
  return { ...createInitialRunState({ startImmediately: true }), ...overrides };
}

const job = { id: "j", title: "Dev", seniorityLevel: "Junior" } as unknown as Job;

function withSteps(...ids: OnboardingStepId[]): OnboardingState {
  return { completedSteps: ids, dismissedHints: [], skipped: false };
}

const CORE: OnboardingStepId[] = [
  "welcome",
  "searchJobs",
  "applyJob",
  "workTask",
  "advanceWeek",
];

describe("nextOnboardingStep", () => {
  it("starts with welcome on a fresh run", () => {
    expect(nextOnboardingStep(run(), fresh())).toEqual({ kind: "step", id: "welcome" });
  });

  it("returns null when skipped or the run is not active", () => {
    expect(nextOnboardingStep(run(), skipOnboarding(fresh()))).toBeNull();
    expect(nextOnboardingStep(run({ runStatus: "setup" }), fresh())).toBeNull();
  });

  it("moves to search jobs after welcome", () => {
    expect(nextOnboardingStep(run(), withSteps("welcome"))).toEqual({
      kind: "step",
      id: "searchJobs",
    });
  });

  it("completes search when offers exist, then asks to apply", () => {
    const state = run({ availableJobs: [job] });
    expect(nextOnboardingStep(state, withSteps("welcome"))).toEqual({
      kind: "step",
      id: "applyJob",
    });
  });

  it("asks to work a task once hired", () => {
    const state = run({ currentJob: job });
    expect(nextOnboardingStep(state, withSteps("welcome"))).toEqual({
      kind: "step",
      id: "workTask",
    });
  });

  it("asks to advance the week after a session of work", () => {
    const state = run({ currentJob: job, totalTasksCompleted: 1 });
    expect(nextOnboardingStep(state, withSteps("welcome"))).toEqual({
      kind: "step",
      id: "advanceWeek",
    });
  });

  it("does not show welcome on a run already underway", () => {
    const state = run({ currentWeek: 5, currentJob: job });
    expect(nextOnboardingStep(state, fresh())).not.toEqual({
      kind: "step",
      id: "welcome",
    });
  });

  it("shows the Focus step only once Focus is under 60", () => {
    const base = run({ currentWeek: 1, currentJob: job, totalTasksCompleted: 1 });
    expect(nextOnboardingStep(base, withSteps(...CORE))).toEqual({
      kind: "step",
      id: "courses",
    });
    const tired = { ...base, player: { ...base.player, currentFocus: 50 } };
    expect(nextOnboardingStep(tired, withSteps(...CORE))).toEqual({
      kind: "step",
      id: "focusDecompress",
    });
    const rested = { ...tired, stats: { ...tired.stats, decompressCount: 1 } };
    expect(nextOnboardingStep(rested, withSteps(...CORE))).toEqual({
      kind: "step",
      id: "courses",
    });
  });

  it("shows the level-up step while an upgrade is pending", () => {
    const base = run({ currentWeek: 1, currentJob: job, totalTasksCompleted: 1 });
    const state = { ...base, player: { ...base.player, level: 2, pendingUpgrades: 1 } };
    expect(nextOnboardingStep(state, withSteps(...CORE))).toEqual({
      kind: "step",
      id: "levelUp",
    });
  });

  it("returns null when everything is done", () => {
    const base = run({
      currentWeek: 1,
      currentJob: job,
      totalTasksCompleted: 1,
      currentCourse: { id: "c" } as never,
    });
    expect(nextOnboardingStep(base, withSteps(...CORE))).toBeNull();
  });
});

describe("contextual hints", () => {
  const base = () =>
    run({ currentWeek: 1, currentJob: job, totalTasksCompleted: 1, currentCourse: { id: "c" } as never });
  const done = withSteps(...CORE);

  it("never fires before the core sequence is done", () => {
    const state = run({ consecutiveDebtWeeks: 1 });
    expect(nextOnboardingStep(state, withSteps("welcome"))).toEqual({
      kind: "step",
      id: "searchJobs",
    });
  });

  it.each([
    ["burnout", { consecutiveZeroFocusWeeks: 1 }],
    ["debt", { consecutiveDebtWeeks: 1 }],
    ["missedDeadline", { currentJobMissedTasks: 1 }],
  ] as const)("fires the %s hint", (id, patch) => {
    expect(nextOnboardingStep({ ...base(), ...patch }, done)).toEqual({ kind: "hint", id });
  });

  it("fires the focused session hint after a round", () => {
    const state = base();
    state.minigameStats = { ...state.minigameStats, rounds: 1 };
    expect(nextOnboardingStep(state, done)).toEqual({ kind: "hint", id: "focusedSession" });
  });

  it("fires once: a dismissed hint stays quiet", () => {
    const state = { ...base(), consecutiveDebtWeeks: 2 };
    const after = dismissOnboardingHint(done, "debt");
    expect(nextOnboardingStep(state, after)).toBeNull();
  });
});

describe("helpers", () => {
  it("auto-completes steps the state already shows as done", () => {
    const state = run({ currentJob: job, totalTasksCompleted: 1 });
    expect(getAutoCompletedSteps(state, withSteps("welcome"))).toEqual([
      "searchJobs",
      "applyJob",
      "workTask",
    ]);
  });

  it("completes steps idempotently", () => {
    const once = completeOnboardingStep(fresh(), "welcome");
    expect(completeOnboardingStep(once, "welcome")).toBe(once);
    expect(once.completedSteps).toEqual(["welcome"]);
  });

  it("knows when the core sequence is done", () => {
    expect(isCoreSequenceDone(fresh())).toBe(false);
    expect(isCoreSequenceDone(withSteps(...CORE))).toBe(true);
  });

  it("replay clears progress and the skip flag", () => {
    expect(replayOnboarding()).toEqual({ completedSteps: [], dismissedHints: [], skipped: false });
  });
});
