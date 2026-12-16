const anchors = new Map<string, HTMLElement>();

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
