import type { NotificationInput } from "../feedback/notifications";

export const PWA_UPDATE_DEDUPE_KEY = "pwa-update-available";
export const PWA_OFFLINE_READY_DEDUPE_KEY = "pwa-offline-ready";

export interface PwaUpdateControllerDeps {
  notify: (input: NotificationInput) => void;
  translate: (key: string) => string;
  applyUpdate: (reloadPage?: boolean) => Promise<void> | void;
}

export interface PwaUpdateHandlers {
  onNeedRefresh: () => void;
  onOfflineReady: () => void;
}

/**
 * Pure controller that bridges Vite PWA service worker lifecycle callbacks
 * to the in-app notification system. Never touches localStorage or opens
 * browser dialogs.
 */
export function createPwaUpdateHandlers({
  notify,
  translate,
  applyUpdate,
}: PwaUpdateControllerDeps): PwaUpdateHandlers {
  return {
    onNeedRefresh: () => {
      notify({
        variant: "info",
        title: translate("pwa.updateAvailable"),
        dedupeKey: PWA_UPDATE_DEDUPE_KEY,
        durationMs: Number.POSITIVE_INFINITY,
        action: {
          label: translate("pwa.reload"),
          onClick: () => {
            void applyUpdate(true);
          },
        },
      });
    },
    onOfflineReady: () => {
      notify({
        variant: "info",
        title: translate("pwa.offlineReady"),
        dedupeKey: PWA_OFFLINE_READY_DEDUPE_KEY,
      });
    },
  };
}
