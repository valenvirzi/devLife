/**
 * Quick Start Guide: Theme System Examples
 *
 * This file contains practical examples of using the theme system.
 * Copy and adapt these patterns in your components.
 */

// ============================================================================
// Example 1: Simple Theme Switcher Button
// ============================================================================

import { useGameStore } from "../store/useGameStore";
import { THEMES } from "../data/themes";
import type { ThemeId } from "../gameEngine/interfaces/Theme";

export function SimpleThemeButton() {
  const theme = useGameStore((state) => state.theme);
  const setTheme = useGameStore((state) => state.setTheme);

  const nextTheme = (Object.keys(THEMES) as ThemeId[]).find(
    (t) => t !== theme,
  ) as ThemeId;

  return (
    <button
      onClick={() => setTheme(nextTheme)}
      style={{
        backgroundColor: "var(--color-primary)",
        color: "var(--color-text)",
        padding: "8px 16px",
        borderRadius: "4px",
        border: "1px solid var(--color-border)",
      }}
    >
      Switch Theme to {THEMES[nextTheme].name}
    </button>
  );
}

// ============================================================================
// Example 2: Component Using Theme Colors
// ============================================================================

export function ThemeAwareCard() {
  return (
    <div
      style={{
        backgroundColor: "var(--color-surface)",
        borderColor: "var(--color-border)",
        color: "var(--color-text)",
        padding: "16px",
        border: "1px solid",
        borderRadius: "8px",
        transition: "all 0.3s ease",
      }}
    >
      <h2 style={{ color: "var(--color-primary)" }}>Theme Aware Card</h2>
      <p style={{ color: "var(--color-text-muted)" }}>
        This card respects the current theme
      </p>
    </div>
  );
}

// ============================================================================
// Example 3: Conditional Colors Based on Theme
// ============================================================================

export function ConditionalTheming() {
  const theme = useGameStore((state) => state.theme);
  const colors = THEMES[theme].colors;

  return (
    <div
      style={{
        backgroundColor: colors.background,
        color: colors.text,
        padding: "16px",
      }}
    >
      <p>Current theme: {THEMES[theme].name}</p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "8px",
          marginTop: "8px",
        }}
      >
        {/* Color swatches */}
        {Object.entries(colors).map(([key, value]) => (
          <div key={key} style={{ textAlign: "center" }}>
            <div
              style={{
                width: "100%",
                height: "40px",
                backgroundColor: value,
                borderRadius: "4px",
                marginBottom: "4px",
              }}
            />
            <span style={{ fontSize: "12px" }}>{key}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Example 4: Unlocking a Theme (Achievement System Integration)
// ============================================================================

export function UnlockThemeOnAchievement() {
  const unlockedThemes = useGameStore((state) => state.unlockedThemes);
  const unlockTheme = useGameStore((state) => state.unlockTheme);

  const handleAchievementUnlock = (achievementId: string) => {
    // Map achievements to themes
    const achievementThemeMap: Record<string, ThemeId> = {};

    const themeToUnlock = achievementThemeMap[achievementId];

    if (themeToUnlock && !unlockedThemes.includes(themeToUnlock)) {
      unlockTheme(themeToUnlock);
      console.log(`🎉 Unlocked theme: ${THEMES[themeToUnlock].name}!`);
    }
  };

  return (
    <button onClick={() => handleAchievementUnlock("first_job_completion")}>
      Simulate Achievement Unlock
    </button>
  );
}

// ============================================================================
// Example 5: Accessing All Theme Info
// ============================================================================

export function ThemeDebugInfo() {
  const theme = useGameStore((state) => state.theme);
  const unlockedThemes = useGameStore((state) => state.unlockedThemes);

  return (
    <pre
      style={{
        backgroundColor: "var(--color-surface)",
        color: "var(--color-text)",
        padding: "12px",
        borderRadius: "4px",
        overflow: "auto",
      }}
    >
      {JSON.stringify(
        {
          currentTheme: theme,
          unlockedThemes,
          availableThemes: Object.keys(THEMES),
          totalThemes: Object.keys(THEMES).length,
          themeDetails: THEMES[theme],
        },
        null,
        2,
      )}
    </pre>
  );
}
