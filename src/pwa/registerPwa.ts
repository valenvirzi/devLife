import { registerSW } from "virtual:pwa-register";
import i18n from "../i18n/config";
import { notify } from "../feedback/notifications";
import { createPwaUpdateHandlers } from "./pwaUpdateController";

export function registerPwa(): void {
  const handlers = createPwaUpdateHandlers({
    notify,
    translate: (key) => i18n.t(key, { ns: "common" }),
    applyUpdate: (reloadPage = true) => updateSW(reloadPage),
  });

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh: handlers.onNeedRefresh,
    onOfflineReady: handlers.onOfflineReady,
  });
}
