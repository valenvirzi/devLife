import { useTranslation } from "react-i18next";
import { previewSound } from "../../audio/audioFeed";
import { sfxGain } from "../../audio/audioDispatcher";
import { SOUND_IDS } from "../../audio/sounds";
import { VIBRATION_PATTERNS } from "../../haptics/patterns";
import { canVibrate, vibrate } from "../../haptics/vibrate";
import { useGameStore } from "../../store/useGameStore";
import { ToggleRow } from "./ToggleRow";

/**
 * Mute, SFX volume and vibration (GDD 05 · Sound and Haptics). Every control
 * writes the schema v2 settings, so changes apply at once and persist.
 */
export function SoundHapticsSettings() {
  const { t } = useTranslation();
  const settings = useGameStore((state) => state.settings);
  const setMasterMuted = useGameStore((state) => state.setMasterMuted);
  const setSfxVolume = useGameStore((state) => state.setSfxVolume);
  const setHaptics = useGameStore((state) => state.setHaptics);
  const setMinigameTapAssist = useGameStore(
    (state) => state.setMinigameTapAssist,
  );

  const vibrationSupported = canVibrate();
  const soundAudible = sfxGain(settings) > 0;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-text-muted text-sm">{t("audio.hint")}</p>

      <ToggleRow
        id="setting-sound-muted"
        label={t("audio.mute")}
        hint={t("audio.muteHint")}
        checked={settings.masterMuted}
        onChange={setMasterMuted}
      />

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="setting-sfx-volume" className="font-medium">
            {t("audio.sfxVolume")}
          </label>
          <output htmlFor="setting-sfx-volume" className="text-text-muted text-sm tabular-nums">
            {settings.sfxVolume}%
          </output>
        </div>
        <input
          id="setting-sfx-volume"
          type="range"
          min={0}
          max={100}
          step={5}
          value={settings.sfxVolume}
          onChange={(event) => setSfxVolume(Number(event.target.value))}
          className="accent-accent-primary w-full cursor-pointer"
        />
      </div>

      <ToggleRow
        id="setting-haptics"
        label={t("audio.haptics")}
        hint={vibrationSupported ? t("audio.hapticsHint") : t("audio.hapticsUnsupported")}
        checked={settings.haptics}
        disabled={!vibrationSupported}
        onChange={setHaptics}
      />

      <ToggleRow
        id="setting-tap-assist"
        label={t("minigames:settings.tapAssist")}
        hint={t("minigames:settings.tapAssistHint")}
        checked={settings.minigameTapAssist}
        disabled={!settings.minigamesEnabled}
        onChange={setMinigameTapAssist}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="ui-button ui-button-secondary px-3 py-2 text-sm"
          disabled={!soundAudible}
          onClick={() => previewSound("taskComplete")}
        >
          {t("audio.testSound")}
        </button>
        {vibrationSupported && (
          <button
            type="button"
            className="ui-button ui-button-secondary px-3 py-2 text-sm"
            disabled={!settings.haptics}
            onClick={() => {
              vibrate(VIBRATION_PATTERNS.success);
            }}
          >
            {t("audio.testVibration")}
          </button>
        )}
      </div>

      {import.meta.env.DEV && (
        <details className="flex flex-col gap-2">
          <summary className="cursor-pointer text-text-muted text-sm">
            {t("audio.previewsDev")}
          </summary>
          <ul className="grid grid-cols-2 gap-2 pt-1">
            {SOUND_IDS.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  className="ui-button ui-button-secondary w-full px-2 py-1.5 text-sm"
                  disabled={!soundAudible}
                  onClick={() => previewSound(id)}
                >
                  {t(`audio.sounds.${id}`)}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
