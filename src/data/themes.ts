import type { Theme } from "../gameEngine/interfaces/Theme";

export const THEMES: Record<string, Theme> = {
  dark: {
    id: "dark",
    name: "Dark Mode",
    colors: {
      primary: "#3b82f6", // blue-500
      secondary: "#a78bfa", // violet-400
      background: "#0f172a", // slate-950
      surface: "#1e293b", // slate-800
      text: "#f1f5f9", // slate-100
      textMuted: "#94a3b8", // slate-400
      accent: "#10b981", // emerald-500
      success: "#10b981", // emerald-500
      warning: "#f59e0b", // amber-500
      error: "#ef4444", // red-500
      border: "#334155", // slate-700
      energyStat: "oklch(90.5% 0.182 98.111)", // yellow-300
      focusStat: "#8b5cf6", // violet-500
      button: "#3b82f6", // blue-500
      buttonText: "#f1f5f9", // slate-100
      xp: "#0ea5e9", // cyan-500
      money: "#10b981", // emerald-500
    },
    isUnlockable: false,
  },

  light: {
    id: "light",
    name: "Light Mode",
    colors: {
      primary: "#1d4ed8", // blue-700
      secondary: "#9333ea", // purple-600
      background: "#f8fafc", // slate-50
      surface: "#f1f5f9", // slate-100
      text: "#0f172a", // slate-950
      textMuted: "#64748b", // slate-500
      accent: "#059669", // emerald-600
      success: "#059669", // emerald-600
      warning: "#d97706", // amber-600
      error: "#dc2626", // red-600
      border: "#cbd5e1", // slate-300
      energyStat: "oklch(90.5% 0.182 98.111)", // yellow-300
      focusStat: "#7c3aed", // violet-600
      button: "#1d4ed8", // blue-700
      buttonText: "#f1f5f9", // slate-100
      xp: "#0284c7", // cyan-600
      money: "#059669", // emerald-600
    },
    isUnlockable: false,
  },
};
