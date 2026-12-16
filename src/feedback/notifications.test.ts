import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  NOTIFICATION_DURATIONS,
  notify,
  useNotificationStore,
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
});
