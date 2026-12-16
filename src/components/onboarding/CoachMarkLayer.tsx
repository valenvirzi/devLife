import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import {
  nextOnboardingStep,
  type OnboardingPrompt,
  type OnboardingStepId,
} from "../../gameEngine/onboarding";
import { useActiveBlockingModal } from "../../week/useWeekGates";
import { useReducedMotion } from "../motion/useReducedMotion";

/** `data-tour` anchors per step, first one present on screen wins. */
const STEP_TARGETS: Record<OnboardingStepId, readonly string[]> = {
  welcome: [],
  searchJobs: ["search-jobs", "nav-job"],
  applyJob: ["apply-job", "nav-job"],
  workTask: ["work-task", "nav-job"],
  advanceWeek: ["advance-week"],
  focusDecompress: ["decompress", "nav-home"],
  levelUp: [],
  randomEvent: [],
  courses: ["nav-courses"],
};

/** Steps the player completes by reading (the rest complete on the action). */
const ACK_STEPS: ReadonlySet<OnboardingStepId> = new Set([
  "welcome",
  "levelUp",
  "randomEvent",
]);

const SPOT_PADDING = 6;
const REMEASURE_MS = 400;

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findTarget(keys: readonly string[]): { key: string; el: Element } | null {
  for (const key of keys) {
    const el = document.querySelector(`[data-tour="${key}"]`);
    if (el) return { key, el };
  }
  return null;
}

function measure(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

function sameRect(a: Rect | null, b: Rect | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height
  );
}

/**
 * Spotlight coach marks and once-only hints (GDD 06 · Onboarding). What to show
 * is the pure `nextOnboardingStep`; this layer only places it. It hides behind
 * every blocking modal and while the week sequence plays, and it never blocks
 * input: the cutout and dimmer ignore the pointer.
 */
export default function CoachMarkLayer() {
  const state = useGameStore();
  const blockingModal = useActiveBlockingModal();
  const advancing = useGameStore((s) => s.weekPresentation.stage !== "idle");
  const prompt = useMemo(
    () => nextOnboardingStep(state, state.onboarding),
    [state],
  );

  // Record steps the state already shows as done (the player did the action).
  const syncOnboarding = useGameStore((s) => s.syncOnboarding);
  useEffect(() => {
    syncOnboarding();
  }, [state, syncOnboarding]);

  if (!prompt || blockingModal !== null || advancing) return null;
  return <CoachMark key={`${prompt.kind}:${prompt.id}`} prompt={prompt} />;
}

function CoachMark({ prompt }: { prompt: OnboardingPrompt }) {
  const { t } = useTranslation("tutorial");
  const reduceMotion = useReducedMotion();
  const completeStep = useGameStore((s) => s.completeOnboardingStep);
  const dismissHint = useGameStore((s) => s.dismissOnboardingHint);
  const skip = useGameStore((s) => s.skipOnboarding);
  const [rect, setRect] = useState<Rect | null>(null);
  const [targetKey, setTargetKey] = useState<string | null>(null);

  const keys = prompt.kind === "step" ? STEP_TARGETS[prompt.id] : [];

  useEffect(() => {
    if (keys.length === 0) return;
    let scrolled = false;
    const update = () => {
      const found = findTarget(keys);
      setTargetKey(found?.key ?? null);
      const next = found ? measure(found.el) : null;
      setRect((prev) => (sameRect(prev, next) ? prev : next));
      if (found && !scrolled) {
        scrolled = true;
        found.el.scrollIntoView({
          block: "center",
          behavior: reduceMotion ? "auto" : "smooth",
        });
      }
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    // Route changes and layout shifts move targets without any event.
    const timer = window.setInterval(update, REMEASURE_MS);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      window.clearInterval(timer);
    };
  }, [keys.join("|"), reduceMotion]); // eslint-disable-line react-hooks/exhaustive-deps

  const isStep = prompt.kind === "step";
  const needsAck =
    prompt.kind === "hint" || (isStep && ACK_STEPS.has(prompt.id));
  const textKey = isStep
    ? prompt.id === "searchJobs" && targetKey === "search-jobs"
      ? "searchJobsHere"
      : prompt.id
    : prompt.id;
  const text = t(`tutorial.${isStep ? "coach" : "hints"}.${textKey}`);

  const acknowledge = () =>
    isStep ? completeStep(prompt.id) : dismissHint(prompt.id);

  const spotlit = rect !== null;
  const aboveTarget =
    spotlit && rect.top + rect.height / 2 > window.innerHeight / 2;
  const cardStyle = spotlit
    ? {
        left: Math.max(
          12,
          Math.min(rect.left + rect.width / 2 - 150, window.innerWidth - 312),
        ),
        ...(aboveTarget
          ? { bottom: window.innerHeight - rect.top + SPOT_PADDING + 12 }
          : { top: rect.top + rect.height + SPOT_PADDING + 12 }),
      }
    : undefined;

  return (
    <div className="pointer-events-none fixed inset-0 z-40" aria-live="polite">
      {spotlit && (
        <div
          aria-hidden="true"
          className="border-accent shadow-background/70 pointer-events-none fixed rounded-xl border-2 shadow-[0_0_0_9999px]"
          style={{
            top: rect.top - SPOT_PADDING,
            left: rect.left - SPOT_PADDING,
            width: rect.width + SPOT_PADDING * 2,
            height: rect.height + SPOT_PADDING * 2,
          }}
        />
      )}
      <div
        role="status"
        data-testid="coach-mark"
        className={`ui-surface border-accent text-text pointer-events-auto fixed flex w-[300px] max-w-[calc(100vw-24px)] flex-col gap-2 border p-3 shadow-lg ${
          spotlit ? "" : "right-0 bottom-28 left-0 mx-auto"
        }`}
        style={cardStyle}
      >
        <p className="text-sm">{text}</p>
        <div className="flex items-center justify-between gap-2">
          {isStep ? (
            <button
              type="button"
              className="text-text-muted min-h-11 cursor-pointer px-2 text-xs underline"
              onClick={skip}
            >
              {t("tutorial.coach.skip")}
            </button>
          ) : (
            <span />
          )}
          {needsAck && (
            <button
              type="button"
              className="ui-button-primary min-h-11 cursor-pointer px-4 py-1 text-sm font-semibold"
              onClick={acknowledge}
            >
              {prompt.kind === "step" && prompt.id === "welcome"
                ? t("tutorial.coach.next")
                : t("tutorial.coach.gotIt")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
