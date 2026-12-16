import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";

/** Skip-all and Replay for the onboarding coach marks (GDD 06 · Onboarding). */
export default function OnboardingSettings() {
  const { t } = useTranslation("tutorial");
  const skipped = useGameStore((s) => s.onboarding.skipped);
  const skip = useGameStore((s) => s.skipOnboarding);
  const replay = useGameStore((s) => s.replayOnboarding);

  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-bold">{t("tutorial.settings.title")}</h3>
      <p className="text-text-muted text-sm">
        {skipped
          ? t("tutorial.settings.skipped")
          : t("tutorial.settings.description")}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          className="ui-button-secondary cursor-pointer px-4 py-2"
          disabled={skipped}
          onClick={skip}
        >
          {t("tutorial.settings.skip")}
        </button>
        <button
          type="button"
          className="ui-button-primary cursor-pointer px-4 py-2"
          onClick={replay}
        >
          {t("tutorial.settings.replay")}
        </button>
      </div>
    </section>
  );
}
