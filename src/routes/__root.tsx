import { useEffect } from "react";
import { Outlet, createRootRoute } from "@tanstack/react-router";
import { I18nextProvider } from "react-i18next";
// import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import i18n from "../i18n/config";
import { ThemeProvider } from "../components/settings/ThemeProvider";
import Header from "../components/navigation/Header";
import NavBar from "../components/navigation/NavBar";
import NotificationStack from "../components/notifications/NotificationStack";
import FloaterLayer from "../components/feedback/FloaterLayer";
import CelebrationLayer from "../components/reveal/CelebrationLayer";
import RevealOverlay from "../components/reveal/RevealOverlay";
import CareerScorecardModal from "../components/career/CareerScorecardModal";
import NewCareerSetup from "../components/career/NewCareerSetup";
import ConversionOfferModal from "../components/job/ConversionOfferModal";
import RandomEventModal from "../components/events/RandomEventModal";
import PerkDraftModal from "../components/perks/PerkDraftModal";
import WeekRecapDisplay from "../components/week/WeekRecapDisplay";
import CoachMarkLayer from "../components/onboarding/CoachMarkLayer";
import { useGameStore } from "../store/useGameStore";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  const language = useGameStore((state) => state.language);
  const runStatus = useGameStore((state) => state.runStatus);

  useEffect(() => {
    if (i18n.language !== language) {
      void i18n.changeLanguage(language);
    }
  }, [language]);

  return (
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <div className="app-shell">
          {runStatus === "setup" ? (
            <NewCareerSetup />
          ) : (
            <>
              <Header />
              <WeekRecapDisplay />
              <CareerScorecardModal />
              <ConversionOfferModal />
              <RandomEventModal />
              <PerkDraftModal />
              <Outlet />
              <NavBar />
            </>
          )}
          <FloaterLayer />
          <CelebrationLayer />
          {runStatus !== "setup" && <CoachMarkLayer />}
          <NotificationStack />
          <RevealOverlay />
          {/* <TanStackRouterDevtools position="bottom-right" /> */}
        </div>
      </ThemeProvider>
    </I18nextProvider>
  );
}
