import { useGameStore } from "../../store/useGameStore";
import { THEMES } from "../../data/themes";
import type { ThemeId } from "../../gameEngine/interfaces/Theme";
import { useTranslation } from "react-i18next";

export function ThemeSwitcher() {
  const { t } = useTranslation();
  const { theme, unlockedThemes, setTheme } = useGameStore();

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-lg font-semibold">{t("common.themes")}</h3>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {Object.entries(THEMES).map(([themeId, themeData]) => {
          const isUnlocked = unlockedThemes.includes(themeId as ThemeId);
          const isSelected = theme === themeId;

          return (
            <button
              key={themeId}
              onClick={() => {
                if (isUnlocked) {
                  setTheme(themeId as ThemeId);
                }
              }}
              disabled={!isUnlocked}
              className={`rounded-sm px-4 py-3 font-medium transition-all ${
                isSelected
                  ? "ring-2 ring-offset-2"
                  : "opacity-60 hover:opacity-80"
              } ${!isUnlocked ? "cursor-not-allowed opacity-40" : "cursor-pointer"} `}
              style={{
                backgroundColor: themeData.colors.surface,
                color: themeData.colors.text,
                borderColor: themeData.colors.border,
                ...(isSelected && {
                  boxShadow: `0 0 0 2px ${themeData.colors.primary}, inset 0 0 0 1px ${themeData.colors.border}`,
                }),
              }}
              title={
                !isUnlocked
                  ? `Unlock: ${themeData.unlockRequirement}`
                  : undefined
              }
            >
              <div className="flex items-center gap-2">
                <div
                  className="h-5 w-5 rounded-full"
                  style={{ backgroundColor: themeData.colors.primary }}
                />
                <span className="text-sm">{themeData.name}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
