import { describe, expect, it, vi } from "vitest";
import type { NotificationInput } from "../feedback/notifications";
import {
  PWA_OFFLINE_READY_DEDUPE_KEY,
  PWA_UPDATE_DEDUPE_KEY,
  createPwaUpdateHandlers,
} from "./pwaUpdateController";

describe("createPwaUpdateHandlers", () => {
  it("emits a persistent in-app notification with a reload action when an update is available", () => {
    const notifications: NotificationInput[] = [];
    const applyUpdate = vi.fn();

    const { onNeedRefresh } = createPwaUpdateHandlers({
      notify: (input) => notifications.push(input),
      translate: (key) => `t:${key}`,
      applyUpdate,
    });

    onNeedRefresh();

    expect(notifications).toHaveLength(1);
    const notification = notifications[0];
    expect(notification.variant).toBe("info");
    expect(notification.title).toBe("t:pwa.updateAvailable");
    expect(notification.dedupeKey).toBe(PWA_UPDATE_DEDUPE_KEY);
    expect(notification.durationMs).toBe(Number.POSITIVE_INFINITY);
    expect(notification.action?.label).toBe("t:pwa.reload");

    notification.action?.onClick();
    expect(applyUpdate).toHaveBeenCalledTimes(1);
    expect(applyUpdate).toHaveBeenCalledWith(true);
  });

  it("emits an info notification when the app is ready for offline use", () => {
    const notifications: NotificationInput[] = [];
    const applyUpdate = vi.fn();

    const { onOfflineReady } = createPwaUpdateHandlers({
      notify: (input) => notifications.push(input),
      translate: (key) => `t:${key}`,
      applyUpdate,
    });

    onOfflineReady();

    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toEqual({
      variant: "info",
      title: "t:pwa.offlineReady",
      dedupeKey: PWA_OFFLINE_READY_DEDUPE_KEY,
    });
    expect(applyUpdate).not.toHaveBeenCalled();
  });
});
