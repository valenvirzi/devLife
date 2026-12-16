import type { FeedbackEvent } from "./feedbackEvents";

type FeedbackSubscriber = (event: FeedbackEvent) => void;

const subscribers = new Set<FeedbackSubscriber>();

export function emitFeedback(events: readonly FeedbackEvent[]): void {
  for (const event of events) {
    for (const subscriber of subscribers) {
      subscriber(event);
    }
  }
}

export function subscribeFeedback(subscriber: FeedbackSubscriber): () => void {
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
}
