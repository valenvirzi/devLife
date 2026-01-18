export interface Theme {
  id: ThemeId;
  name: string;
  colors: {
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
    mentalStat: string;
    button: string;
    buttonText: string;
    xp: string;
    money: string;
  };
  isUnlockable: boolean;
  unlockRequirement?: string; // Achievement ID
}

export type ThemeId = string;
