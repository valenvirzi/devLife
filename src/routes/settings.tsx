import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import packageJson from "../../package.json";
import { MinigameSettings } from "../components/minigames/MinigameSettings";
import ClearLocalStorageBtn from "../components/settings/ClearLocalStorageBtn";
import LanguageSwitcher from "../components/settings/LanguageSwitcher";
import OnboardingSettings from "../components/settings/OnboardingSettings";
import ResetGameBtn from "../components/settings/ResetGameBtn";
import { SaveTransferControls } from "../components/settings/SaveTransferControls";
import { SoundHapticsSettings } from "../components/settings/SoundHapticsSettings";
import StorageNotice from "../components/settings/StorageNotice";
import { ThemeSwitcher } from "../components/settings/ThemeSwitcher";
import { ToggleRow } from "../components/settings/ToggleRow";
import { useGameStore } from "../store/useGameStore";

export const Route = createFileRoute("/settings")({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  const reduceMotion = useGameStore((state) => state.settings.reduceMotion);
  const setReduceMotion = useGameStore((state) => state.setReduceMotion);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-4 pb-28">
      <h1 className="text-xl font-bold">{t("settings.settings")}</h1>

      {/* Game */}
      <section
        aria-labelledby="settings-section-game"
        className="ui-card flex flex-col gap-4 p-4"
      >
        <h3 id="settings-section-game" className="text-base font-bold">
          {t("settings.sections.game")}
        </h3>
        <LanguageSwitcher />
        <hr className="border-border" />
        <MinigameSettings />
        <hr className="border-border" />
        <div className="flex flex-col gap-0.5">
          <span className="font-medium">
            {t("settings.game.fastAdvanceTitle")}
          </span>
          <p className="text-text-muted text-sm">
            {t("navigation.fastAdvanceHint")}
          </p>
        </div>
      </section>

      {/* Look */}
      <section
        aria-labelledby="settings-section-look"
        className="ui-card flex flex-col gap-4 p-4"
      >
        <h3 id="settings-section-look" className="text-base font-bold">
          {t("settings.sections.look")}
        </h3>
        <ToggleRow
          id="setting-reduce-motion"
          label={t("settings.look.reduceMotion")}
          hint={t("settings.look.reduceMotionHint")}
          checked={reduceMotion}
          onChange={setReduceMotion}
        />
        <hr className="border-border" />
        <ThemeSwitcher />
      </section>

      {/* Sound & haptics */}
      <section
        aria-labelledby="settings-section-sound"
        className="ui-card flex flex-col gap-4 p-4"
      >
        <h3 id="settings-section-sound" className="text-base font-bold">
          {t("settings.sections.soundHaptics")}
        </h3>
        <SoundHapticsSettings />
      </section>

      {/* Data */}
      <section
        aria-labelledby="settings-section-data"
        className="ui-card flex flex-col gap-4 p-4"
      >
        <div className="flex flex-col gap-1">
          <h3 id="settings-section-data" className="text-base font-bold">
            {t("settings.sections.data")}
          </h3>
          <p className="text-text-muted text-sm">
            {t("settings.data.description")}
          </p>
        </div>
        <SaveTransferControls />
        <hr className="border-border" />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <ResetGameBtn />
          <ClearLocalStorageBtn />
        </div>
      </section>

      {/* Help */}
      <section
        aria-labelledby="settings-section-help"
        className="ui-card flex flex-col gap-4 p-4"
      >
        <h3 id="settings-section-help" className="text-base font-bold">
          {t("settings.sections.help")}
        </h3>
        <OnboardingSettings />
        <StorageNotice />
        <div className="text-text-muted flex items-center justify-between text-xs">
          <span>{t("settings.help.versionLabel")}</span>
          <span className="font-mono">v{packageJson.version}</span>
        </div>
      </section>
    </main>
  );
}
