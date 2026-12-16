import { createFileRoute } from "@tanstack/react-router";
import { ThemeSwitcher } from "../components/settings/ThemeSwitcher";
import ResetGameBtn from "../components/settings/ResetGameBtn";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../components/settings/LanguageSwitcher";
import ClearLocalStorageBtn from "../components/settings/ClearLocalStorageBtn";
import { MinigameSettings } from "../components/minigames/MinigameSettings";
import { SoundHapticsSettings } from "../components/settings/SoundHapticsSettings";
import StorageNotice from "../components/settings/StorageNotice";
import OnboardingSettings from "../components/settings/OnboardingSettings";

export const Route = createFileRoute("/settings")({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <main className="flex flex-col gap-4 px-5 py-4">
      <h2 className="text-xl font-bold">{t("settings.settings")}</h2>
      <ThemeSwitcher />
      <hr className="border-border" />
      <LanguageSwitcher />
      <hr className="border-border" />
      <MinigameSettings />
      <hr className="border-border" />
      <SoundHapticsSettings />
      <hr className="border-border" />
      <OnboardingSettings />
      <hr className="border-border" />
      <StorageNotice />
      <hr className="border-border" />
      <ResetGameBtn />
      <ClearLocalStorageBtn />
    </main>
  );
}
