import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_VISIBLE_NOTIFICATIONS,
  NOTIFICATION_DURATIONS,
  notify,
  selectVisibleNotifications,
  useNotificationStore,
  type Notification,
} from "./notifications";

describe("notifications", () => {
  beforeEach(() => {
    vi.spyOn(Date, "now").mockReturnValue(1000);
    useNotificationStore.setState({ notifications: [], expanded: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("deduplicates matching titles and variants within two seconds", () => {
    notify({ variant: "reward", title: "Rewards claimed" });
    vi.spyOn(Date, "now").mockReturnValue(2500);
    notify({ variant: "reward", title: "Rewards claimed" });

    expect(useNotificationStore.getState().notifications).toHaveLength(1);
    expect(useNotificationStore.getState().notifications[0]).toMatchObject({
      count: 2,
      createdAt: 2500,
      expiresAt: 2500 + NOTIFICATION_DURATIONS.reward,
    });
  });

  it("does not deduplicate after two seconds or across variants", () => {
    notify({ variant: "info", title: "Update" });
    vi.spyOn(Date, "now").mockReturnValue(3001);
    notify({ variant: "info", title: "Update" });
    notify({ variant: "success", title: "Update" });

    expect(useNotificationStore.getState().notifications).toHaveLength(3);
  });

  it("keeps danger notifications persistent", () => {
    notify({ variant: "danger", title: "Unexpected error" });

    expect(useNotificationStore.getState().notifications[0].expiresAt).toBe(
      Number.POSITIVE_INFINITY,
    );
    expect(useNotificationStore.getState().notifications[0].durationMs).toBe(
      Number.POSITIVE_INFINITY,
    );
  });

  it("pauses and resumes a notification countdown", () => {
    notify({ variant: "success", title: "Saved" });
    const id = useNotificationStore.getState().notifications[0].id;
    vi.spyOn(Date, "now").mockReturnValue(1500);
    useNotificationStore.getState().pauseNotification(id);
    vi.spyOn(Date, "now").mockReturnValue(2500);
    useNotificationStore.getState().resumeNotification(id);

    expect(useNotificationStore.getState().notifications[0]).toMatchObject({
      expiresAt: 1000 + NOTIFICATION_DURATIONS.success + 1000,
      pausedAt: undefined,
    });
  });

  it("uses an explicit duration override instead of the variant default", () => {
    notify({ variant: "success", title: "Sold", durationMs: 5000 });

    expect(useNotificationStore.getState().notifications[0]).toMatchObject({
      durationMs: 5000,
      expiresAt: 1000 + 5000,
    });
  });

  it("prunes only notifications whose countdown has finished and are not paused", () => {
    notify({ variant: "danger", title: "Stays" });
    notify({ variant: "info", title: "Short" });
    const [, short] = useNotificationStore.getState().notifications;
    useNotificationStore.getState().pauseNotification(short.id);
    vi.spyOn(Date, "now").mockReturnValue(1000 + NOTIFICATION_DURATIONS.info + 1);

    useNotificationStore.getState().pruneExpired();

    const titles = useNotificationStore.getState().notifications.map((n) => n.title);
    expect(titles).toEqual(["Stays", "Short"]);

    useNotificationStore.getState().resumeNotification(short.id);
    useNotificationStore.getState().pruneExpired(Date.now() + 10_000);
    expect(useNotificationStore.getState().notifications.map((n) => n.title)).toEqual(["Stays"]);
  });

  it("pauses notifications behind the front card while collapsed so they do not expire together", () => {
    notify({ variant: "success", title: "First" });
    notify({ variant: "success", title: "Second" });
    notify({ variant: "reward", title: "Third" });

    // Third is at the front; First and Second are paused behind it.
    const initial = useNotificationStore.getState().notifications;
    expect(initial[0].pausedAt).toBe(1000);
    expect(initial[1].pausedAt).toBe(1000);
    expect(initial[2].pausedAt).toBeUndefined();

    // When Third expires, Second moves to the front with its full duration.
    const t1 = 1000 + NOTIFICATION_DURATIONS.reward;
    vi.spyOn(Date, "now").mockReturnValue(t1);
    useNotificationStore.getState().pruneExpired(t1);

    const afterThird = useNotificationStore.getState().notifications;
    expect(afterThird.map((n) => n.title)).toEqual(["First", "Second"]);
    expect(afterThird[0].pausedAt).toBe(1000);
    expect(afterThird[1].pausedAt).toBeUndefined();
    expect(afterThird[1].expiresAt).toBe(t1 + NOTIFICATION_DURATIONS.success);

    // When Second expires, First moves to the front with its full duration.
    const t2 = t1 + NOTIFICATION_DURATIONS.success;
    vi.spyOn(Date, "now").mockReturnValue(t2);
    useNotificationStore.getState().pruneExpired(t2);

    const afterSecond = useNotificationStore.getState().notifications;
    expect(afterSecond.map((n) => n.title)).toEqual(["First"]);
    expect(afterSecond[0].pausedAt).toBeUndefined();
    expect(afterSecond[0].expiresAt).toBe(t2 + NOTIFICATION_DURATIONS.success);
  });

  it("preserves remaining duration when a notification is covered partway through and later uncovered", () => {
    notify({ variant: "success", title: "First" });

    // 1s passes while First is visible; Second arrives and covers it.
    vi.spyOn(Date, "now").mockReturnValue(2000);
    notify({ variant: "info", title: "Second" });

    const [first, second] = useNotificationStore.getState().notifications;
    expect(first.pausedAt).toBe(2000);
    expect(second.pausedAt).toBeUndefined();

    // User dismisses Second 500ms later; First should have 2500ms remaining.
    vi.spyOn(Date, "now").mockReturnValue(2500);
    useNotificationStore.getState().removeNotification(second.id);

    const [uncovered] = useNotificationStore.getState().notifications;
    expect(uncovered.pausedAt).toBeUndefined();
    expect(uncovered.expiresAt).toBe(2500 + (NOTIFICATION_DURATIONS.success - 1000));
  });

  it("resumes hidden notifications when expanded and pauses them again when collapsed", () => {
    notify({ variant: "success", title: "First" });
    notify({ variant: "success", title: "Second" });

    vi.spyOn(Date, "now").mockReturnValue(2000);
    useNotificationStore.getState().toggleExpanded();
    expect(useNotificationStore.getState().expanded).toBe(true);
    expect(useNotificationStore.getState().notifications.every((n) => n.pausedAt === undefined)).toBe(true);
    expect(useNotificationStore.getState().notifications[0].expiresAt).toBe(
      2000 + NOTIFICATION_DURATIONS.success,
    );

    vi.spyOn(Date, "now").mockReturnValue(2500);
    useNotificationStore.getState().toggleExpanded();
    expect(useNotificationStore.getState().expanded).toBe(false);
    expect(useNotificationStore.getState().notifications[0].pausedAt).toBe(2500);
    expect(useNotificationStore.getState().notifications[1].pausedAt).toBeUndefined();
  });

  it("shows the newest three as a deck, and everything when expanded", () => {
    const list = ["a", "b", "c", "d"].map(
      (title) => ({ id: title, title } as Notification),
    );

    const collapsed = selectVisibleNotifications(list, false);
    expect(collapsed.map((n) => n.title)).toEqual(["d", "c", "b"]);
    expect(collapsed).toHaveLength(MAX_VISIBLE_NOTIFICATIONS);

    expect(selectVisibleNotifications(list, true).map((n) => n.title)).toEqual(["d", "c", "b", "a"]);
  });
});
