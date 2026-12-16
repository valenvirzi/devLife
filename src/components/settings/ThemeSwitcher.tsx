import { useState } from "react";
import { Check, ChevronDown, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { THEMES } from "../../data/themes";
import { getAchievementForTheme } from "../../gameEngine/achievements";
import {
  ALL_THEME_IDS,
  type ThemeId,
} from "../../gameEngine/interfaces/Theme";
import { useGameStore } from "../../store/useGameStore";

export function ThemeSwitcher() {
  const { t } = useTranslation();
  const theme = useGameStore((state) => state.theme);
  const unlockedThemes = useGameStore((state) => state.unlockedThemes);
  const setTheme = useGameStore((state) => state.setTheme);
  const [showLocked, setShowLocked] = useState(false);

  const unlockedThemeIds = ALL_THEME_IDS.filter((themeId) =>
    unlockedThemes.includes(themeId),
  );
  const lockedThemeIds = ALL_THEME_IDS.filter(
    (themeId) => !unlockedThemes.includes(themeId),
  );

  const renderThemeCard = (themeId: ThemeId) => {
    const themeData = THEMES[themeId];
    const isUnlocked = unlockedThemes.includes(themeId);
    const isSelected = theme === themeId;
    const { colors, preview } = themeData;
    const unlockingAchievement = getAchievementForTheme(themeId);

    return (
      <li key={themeId}>
        <button
          type="button"
          disabled={!isUnlocked}
          aria-pressed={isSelected}
          onClick={() => setTheme(themeId)}
          className={`ui-card flex w-full flex-col gap-3 p-3 text-left ${
            isUnlocked ? "cursor-pointer" : "cursor-not-allowed"
          } ${isSelected ? "ring-accent ring-2" : ""}`}
        >
          {/* Swatch preview rendered with the theme's own tokens */}
          <div
            className="flex h-16 items-center gap-2 overflow-hidden p-2"
            style={{
              background: preview.ambientBg
                ? `${preview.ambientBg}, ${colors.background}`
                : colors.background,
              borderRadius: preview.radius,
              border: `${preview.borderWidth} solid ${colors.border}`,
              boxShadow: preview.shadow,
              fontFamily: preview.isMonospace ? "monospace" : undefined,
              opacity: isUnlocked ? 1 : 0.45,
              backdropFilter: preview.isGlass ? "blur(6px)" : undefined,
            }}
            aria-hidden="true"
          >
            <div
              className="flex h-full flex-1 flex-col justify-center gap-1 px-2"
              style={{
                backgroundColor: colors.surface,
                borderRadius: preview.radius,
                border: `${preview.borderWidth} solid ${colors.border}`,
                boxShadow: preview.shadow,
              }}
            >
              <span
                className="block h-1.5 w-3/4 rounded-full"
                style={{ backgroundColor: colors.text }}
              />
              <span
                className="block h-1.5 w-1/2 rounded-full"
                style={{ backgroundColor: colors.textMuted }}
              />
            </div>
            <div className="flex flex-col gap-1">
              {[colors.primary, colors.secondary, colors.accent].map(
                (swatch) => (
                  <span
                    key={swatch}
                    className="block h-3 w-3 rounded-full"
                    style={{ backgroundColor: swatch }}
                  />
                ),
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{t(themeData.nameKey)}</span>
              <span
                className={`flex items-center gap-1 text-xs font-medium ${
                  isSelected
                    ? "text-accent"
                    : isUnlocked
                      ? "text-success"
                      : "text-text-muted"
                }`}
              >
                {isUnlocked ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isSelected
                  ? t("themes.selected")
                  : isUnlocked
                    ? t("themes.unlocked")
                    : t("themes.locked")}
              </span>
            </div>
            <p className="text-text-muted text-xs">
              {t(themeData.descriptionKey)}
            </p>
            {!isUnlocked && unlockingAchievement && (
              <p className="text-warning text-xs font-medium">
                {t("themes.unlockHintLabel")}:{" "}
                {t(`achievements:achievements.items.${unlockingAchievement.id}.name`)}
                {" — "}
                {t(`achievements:achievements.items.${unlockingAchievement.id}.description`)}
              </p>
            )}
          </div>
        </button>
      </li>
    );
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h4 className="font-semibold">{t("themes.title")}</h4>
        <p className="text-text-muted text-sm">{t("themes.galleryHint")}</p>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {unlockedThemeIds.map(renderThemeCard)}
      </ul>
      {lockedThemeIds.length > 0 && (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            aria-expanded={showLocked}
            aria-controls="locked-themes-grid"
            onClick={() => setShowLocked((prev) => !prev)}
            className="ui-button-secondary flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm font-semibold"
          >
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4" aria-hidden="true" />
              {t("themes.lockedCount", {
                count: lockedThemeIds.length,
                defaultValue: `Locked themes (${lockedThemeIds.length})`,
              })}
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                showLocked ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>
          {showLocked && (
            <ul
              id="locked-themes-grid"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {lockedThemeIds.map(renderThemeCard)}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
