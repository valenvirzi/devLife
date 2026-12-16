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
    notify({ variant: "info", title: "Short" });
    notify({ variant: "danger", title: "Stays" });
    const [short] = useNotificationStore.getState().notifications;
    useNotificationStore.getState().pauseNotification(short.id);
    vi.spyOn(Date, "now").mockReturnValue(1000 + NOTIFICATION_DURATIONS.info + 1);

    useNotificationStore.getState().pruneExpired();

    const titles = useNotificationStore.getState().notifications.map((n) => n.title);
    expect(titles).toEqual(["Short", "Stays"]);

    useNotificationStore.getState().resumeNotification(short.id);
    useNotificationStore.getState().pruneExpired(Date.now() + 10_000);
    expect(useNotificationStore.getState().notifications.map((n) => n.title)).toEqual(["Stays"]);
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
