import { useEffect } from "react";
import { useGameStore } from "../../store/useGameStore";
import { THEMES } from "../../data/themes";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useGameStore((state) => state.theme);

  useEffect(() => {
    const themeData = THEMES[theme];
    if (!themeData) return;

    const root = document.documentElement;

    // Set CSS variables for all theme colors
    Object.entries(themeData.colors).forEach(([key, value]) => {
      root.style.setProperty(`--color-${key}`, value);
    });

    // Add theme class to html element
    root.classList.remove(...Object.keys(THEMES));
    root.classList.add(theme);
  }, [theme]);

  return <>{children}</>;
}
