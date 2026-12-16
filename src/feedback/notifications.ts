import { create } from "zustand";

export type NotificationVariant =
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "reward";

export type NotificationChip =
  | { type: "xp"; amount: number }
  | { type: "money"; amount: number }
  | { type: "energy"; amount: number }
  | { type: "focus"; amount: number }
  | { type: "skill"; skill: string; amount: number }
  | { type: "progress"; amount: number };

export interface NotificationAction {
  label: string;
  onClick: () => void;
}

export interface NotificationInput {
  variant: NotificationVariant;
  title: string;
  chips?: NotificationChip[];
  action?: NotificationAction;
  dedupeKey?: string;
  /** Overrides the variant duration (used for the 5 s sale Undo window). */
  durationMs?: number;
}

export interface Notification extends NotificationInput {
  id: string;
  count: number;
  createdAt: number;
  expiresAt: number;
  durationMs: number;
  pausedAt?: number;
  /** True while the user is hovering, pressing, or focusing this pill. */
  userPaused?: boolean;
}

interface NotificationState {
  notifications: Notification[];
  expanded: boolean;
  addNotification: (input: NotificationInput) => void;
  removeNotification: (id: string) => void;
  pauseNotification: (id: string) => void;
  resumeNotification: (id: string) => void;
  toggleExpanded: () => void;
  pruneExpired: (now?: number) => void;
}

/** Newest notifications shown in the collapsed deck (front card plus two behind). */
export const MAX_VISIBLE_NOTIFICATIONS = 3;

/**
 * Collapsed: the newest {@link MAX_VISIBLE_NOTIFICATIONS}, newest first.
 * Expanded: every notification, newest first.
 */
export function selectVisibleNotifications(
  notifications: readonly Notification[],
  expanded: boolean,
): Notification[] {
  const newestFirst = [...notifications].reverse();
  return expanded
    ? newestFirst
    : newestFirst.slice(0, MAX_VISIBLE_NOTIFICATIONS);
}

export const NOTIFICATION_DURATIONS: Record<NotificationVariant, number> = {
  info: 3000,
  success: 3500,
  reward: 4000,
  warning: 6000,
  danger: Number.POSITIVE_INFINITY,
};

function matchesForDedupe(
  notification: Notification,
  input: NotificationInput,
): boolean {
  if (notification.variant !== input.variant) return false;
  if (input.dedupeKey !== undefined) {
    return notification.dedupeKey === input.dedupeKey;
  }
  return notification.title === input.title;
}

function syncNotificationPause(
  notification: Notification,
  isOccluded: boolean,
  now: number,
): Notification {
  if (notification.durationMs === Number.POSITIVE_INFINITY) {
    return notification;
  }
  const shouldPause = Boolean(notification.userPaused) || isOccluded;
  if (shouldPause && notification.pausedAt === undefined) {
    return { ...notification, pausedAt: now };
  }
  if (!shouldPause && notification.pausedAt !== undefined) {
    return {
      ...notification,
      expiresAt: notification.expiresAt + (now - notification.pausedAt),
      pausedAt: undefined,
    };
  }
  return notification;
}

/**
 * When the deck is collapsed, only the front (newest) notification is readable;
 * notifications behind it stay paused until they reach the front or the deck expands.
 */
function syncDeckTimers(
  notifications: Notification[],
  expanded: boolean,
  now: number,
): Notification[] {
  const lastIndex = notifications.length - 1;
  return notifications.map((notification, index) =>
    syncNotificationPause(notification, !expanded && index < lastIndex, now),
  );
}

export const useNotificationStore = create<NotificationState>()((set) => ({
  notifications: [],
  expanded: false,
  addNotification: (input) =>
    set((state) => {
      const now = Date.now();
      const duplicate = [...state.notifications]
        .reverse()
        .find(
          (notification) =>
            matchesForDedupe(notification, input) &&
            now - notification.createdAt <= 2000,
        );

      if (duplicate) {
        const durationMs =
          input.durationMs ?? NOTIFICATION_DURATIONS[input.variant];
        const updated = state.notifications.map((notification) =>
          notification.id === duplicate.id
            ? {
                ...notification,
                ...input,
                count: notification.count + 1,
                createdAt: now,
                durationMs,
                expiresAt: now + durationMs,
                pausedAt: undefined,
              }
            : notification,
        );
        return {
          notifications: syncDeckTimers(updated, state.expanded, now),
        };
      }

      const durationMs =
        input.durationMs ?? NOTIFICATION_DURATIONS[input.variant];
      const next: Notification[] = [
        ...state.notifications,
        {
          ...input,
          id: crypto.randomUUID(),
          count: 1,
          createdAt: now,
          durationMs,
          expiresAt: now + durationMs,
        },
      ];
      return {
        notifications: syncDeckTimers(next, state.expanded, now),
      };
    }),
  removeNotification: (id) =>
    set((state) => {
      const now = Date.now();
      const remaining = state.notifications.filter(
        (notification) => notification.id !== id,
      );
      const expanded = remaining.length > 1 ? state.expanded : false;
      return {
        expanded,
        notifications: syncDeckTimers(remaining, expanded, now),
      };
    }),
  pauseNotification: (id) =>
    set((state) => {
      const now = Date.now();
      const lastIndex = state.notifications.length - 1;
      return {
        notifications: state.notifications.map((notification, index) => {
          if (notification.id !== id) return notification;
          const isOccluded = !state.expanded && index < lastIndex;
          return syncNotificationPause(
            { ...notification, userPaused: true },
            isOccluded,
            now,
          );
        }),
      };
    }),
  resumeNotification: (id) =>
    set((state) => {
      const now = Date.now();
      const lastIndex = state.notifications.length - 1;
      return {
        notifications: state.notifications.map((notification, index) => {
          if (notification.id !== id) return notification;
          const isOccluded = !state.expanded && index < lastIndex;
          return syncNotificationPause(
            { ...notification, userPaused: false },
            isOccluded,
            now,
          );
        }),
      };
    }),
  toggleExpanded: () =>
    set((state) => {
      const now = Date.now();
      const expanded = !state.expanded;
      return {
        expanded,
        notifications: syncDeckTimers(state.notifications, expanded, now),
      };
    }),
  pruneExpired: (now = Date.now()) =>
    set((state) => {
      const remaining = state.notifications.filter(
        (notification) =>
          notification.pausedAt !== undefined ||
          notification.expiresAt > now,
      );
      if (remaining.length === state.notifications.length) {
        return state;
      }
      const expanded = remaining.length > 1 ? state.expanded : false;
      return {
        expanded,
        notifications: syncDeckTimers(remaining, expanded, now),
      };
    }),
}));

export function notify(input: NotificationInput): void {
  useNotificationStore.getState().addNotification(input);
}
