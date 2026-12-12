import { useEffect } from "react";
import { THEMES } from "../../data/themes";
import { ALL_THEME_IDS, type ThemeId } from "../../gameEngine/interfaces/Theme";
import { useGameStore } from "../../store/useGameStore";

const LIGHT_COLOR_SCHEME_THEMES: ReadonlySet<ThemeId> = new Set([
  "light",
  "neo-brutalism",
  "neumorphism",
  "claymorphism",
]);

function toKebabCase(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useGameStore((state) => state.theme);

  useEffect(() => {
    const themeData = THEMES[theme] ?? THEMES.dark;
    const root = document.documentElement;

    // Set canonical data-theme attribute for design-system CSS tokens
    root.setAttribute("data-theme", themeData.id);
    root.style.colorScheme = LIGHT_COLOR_SCHEME_THEMES.has(themeData.id)
      ? "light"
      : "dark";

    // Sync kebab-case color tokens (fixing previous camelCase mismatch)
    for (const [key, value] of Object.entries(themeData.colors)) {
      root.style.setProperty(`--color-${toKebabCase(key)}`, value);
    }

    // Remove any legacy class-based theme markers
    root.classList.remove(...ALL_THEME_IDS);
  }, [theme]);

  return <>{children}</>;
}
