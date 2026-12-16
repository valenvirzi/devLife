import "./index.css";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createRouter } from "@tanstack/react-router";

// Initialize i18n before router
import "./i18n/config";

// Import the generated route tree
import { routeTree } from "./routeTree.gen";
import { startNotificationFeed } from "./feedback/notificationFeed";
import { startFloaterFeed } from "./feedback/floaterFeed";
import { startCelebrationFeed } from "./feedback/celebrationFeed";
import { startAudioFeed } from "./audio/audioFeed";
import { startHapticsFeed } from "./haptics/hapticsFeed";
import { registerPwa } from "./pwa/registerPwa";

// Create a new router instance
const router = createRouter({ routeTree });
startNotificationFeed();
startFloaterFeed();
startCelebrationFeed();
startAudioFeed();
startHapticsFeed();
registerPwa();

// Register the router instance for type safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Render the app
const rootElement = document.getElementById("root")!;
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}
