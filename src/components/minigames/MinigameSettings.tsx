import { useTranslation } from "react-i18next";
import type { WordRainInputMode } from "../../gameEngine/interfaces/Persistence";
import { useGameStore } from "../../store/useGameStore";

interface ToggleRowProps {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ id, label, hint, checked, disabled, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <p id={`${id}-hint`} className="text-text-muted text-sm">
          {hint}
        </p>
      </div>
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-describedby={`${id}-hint`}
        className="mt-1 h-5 w-5 shrink-0 cursor-pointer"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </div>
  );
}

/** Minigames on/off plus the two accessibility assists (GDD 03). */
export function MinigameSettings() {
  const { t } = useTranslation("minigames");
  const settings = useGameStore((s) => s.settings);
  const setMinigamesEnabled = useGameStore((s) => s.setMinigamesEnabled);
  const setMinigameExtendedTime = useGameStore((s) => s.setMinigameExtendedTime);
  const setMinigameTapAssist = useGameStore((s) => s.setMinigameTapAssist);
  const setWordRainInputMode = useGameStore((s) => s.setWordRainInputMode);

  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-semibold">{t("settings.title")}</h3>
      <ToggleRow
        id="setting-minigames"
        label={t("settings.enabled")}
        hint={t("settings.enabledHint")}
        checked={settings.minigamesEnabled}
        onChange={setMinigamesEnabled}
      />
      <ToggleRow
        id="setting-extended-time"
        label={t("settings.extendedTime")}
        hint={t("settings.extendedTimeHint")}
        checked={settings.minigameExtendedTime}
        disabled={!settings.minigamesEnabled}
        onChange={setMinigameExtendedTime}
      />
      <ToggleRow
        id="setting-tap-assist"
        label={t("settings.tapAssist")}
        hint={t("settings.tapAssistHint")}
        checked={settings.minigameTapAssist}
        disabled={!settings.minigamesEnabled}
        onChange={setMinigameTapAssist}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <label htmlFor="setting-word-rain-mode" className="font-medium">
            {t("settings.wordRainMode")}
          </label>
          <p id="setting-word-rain-mode-hint" className="text-text-muted text-sm">
            {t("settings.wordRainModeHint")}
          </p>
        </div>
        <select
          id="setting-word-rain-mode"
          aria-describedby="setting-word-rain-mode-hint"
          className="ui-card border-border bg-surface text-text h-9 shrink-0 rounded-md border px-2 text-sm font-medium"
          value={settings.wordRainInputMode}
          disabled={!settings.minigamesEnabled}
          onChange={(event) =>
            setWordRainInputMode(event.target.value as WordRainInputMode)
          }
        >
          <option value="auto">{t("settings.wordRainModeAuto")}</option>
          <option value="type">{t("settings.wordRainModeType")}</option>
          <option value="tap">{t("settings.wordRainModeTap")}</option>
        </select>
      </div>
    </section>
  );
}
