export const ALL_THEME_IDS = [
  "dark",
  "light",
  "monokai",
  "dracula",
  "crt-terminal",
  "synthwave-84",
  "neo-brutalism",
  "neumorphism",
  "claymorphism",
  "liquid-glass",
] as const;

export type ThemeId = (typeof ALL_THEME_IDS)[number];

export type ThemeCategory = "default" | "dev-palette" | "ui-style";

export interface ThemeColors {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  accent: string;
  success: string;
  warning: string;
  error: string;
  border: string;
  energyStat: string;
  focusStat: string;
  button: string;
  buttonText: string;
  xp: string;
  money: string;
}

export interface ThemePreviewStyle {
  radius: string;
  borderWidth: string;
  shadow: string;
  ambientBg?: string;
  isGlass?: boolean;
  isMonospace?: boolean;
}

export interface Theme {
  id: ThemeId;
  category: ThemeCategory;
  name: string;
  nameKey: string;
  descriptionKey: string;
  colors: ThemeColors;
  preview: ThemePreviewStyle;
  isUnlockable: boolean;
  unlockRequirementKey?: string;
}
