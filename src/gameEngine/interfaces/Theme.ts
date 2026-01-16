export interface Theme {
  id: ThemeId;
  name: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    border: string;
  };
  isUnlocked: boolean;
  unlockRequirement: string;
}

export type ThemeId =
  | "light"
  | "dark"
  | "solarized"
  | "dracula"
  | "monokai"
  | "nord";
