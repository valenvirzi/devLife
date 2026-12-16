const anchors = new Map<string, HTMLElement>();

/**
 * Where floaters spawn (GDD 05 · micro-feedback). Components register these with
 * `useFeedbackAnchor`; event anchors that are not listed here are ignored.
 */
export const FEEDBACK_ANCHORS = {
  energy: "header-energy",
  focus: "header-focus",
  money: "header-money",
  xp: "header-xp",
  currentJobTask: "current-job-task",
  courseFinalProject: "course-final-project",
  perkBadge: "header-perks",
} as const;

export function registerFeedbackAnchor(id: string, element: HTMLElement | null): void {
  if (element) {
    anchors.set(id, element);
  } else {
    anchors.delete(id);
  }
}

export function getFeedbackAnchor(id: string): HTMLElement | undefined {
  return anchors.get(id);
}
