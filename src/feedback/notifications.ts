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
  | { type: "skill"; skill: string; amount: number };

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
}

export interface Notification extends NotificationInput {
  id: string;
  count: number;
  createdAt: number;
  expiresAt: number;
  durationMs: number;
  pausedAt?: number;
}

interface NotificationState {
  notifications: Notification[];
  expanded: boolean;
  addNotification: (input: NotificationInput) => void;
  removeNotification: (id: string) => void;
  pauseNotification: (id: string) => void;
  resumeNotification: (id: string) => void;
  toggleExpanded: () => void;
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
        const durationMs = NOTIFICATION_DURATIONS[input.variant];
        return {
          notifications: state.notifications.map((notification) =>
            notification.id === duplicate.id
              ? {
                  ...notification,
                  ...input,
                  count: notification.count + 1,
                  createdAt: now,
                  durationMs,
                  expiresAt: now + durationMs,
                }
              : notification,
          ),
        };
      }

      const durationMs = NOTIFICATION_DURATIONS[input.variant];
      return {
        notifications: [
          ...state.notifications,
          {
            ...input,
            id: crypto.randomUUID(),
            count: 1,
            createdAt: now,
            durationMs,
            expiresAt: now + durationMs,
          },
        ],
      };
    }),
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter(
        (notification) => notification.id !== id,
      ),
    })),
  pauseNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.map((notification) =>
        notification.id === id &&
        notification.durationMs !== Number.POSITIVE_INFINITY &&
        notification.pausedAt === undefined
          ? { ...notification, pausedAt: Date.now() }
          : notification,
      ),
    })),
  resumeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.map((notification) =>
        notification.id === id && notification.pausedAt !== undefined
          ? {
              ...notification,
              expiresAt:
                notification.expiresAt + (Date.now() - notification.pausedAt),
              pausedAt: undefined,
            }
          : notification,
      ),
    })),
  toggleExpanded: () =>
    set((state) => ({ expanded: !state.expanded })),
}));

export function notify(input: NotificationInput): void {
  useNotificationStore.getState().addNotification(input);
}
