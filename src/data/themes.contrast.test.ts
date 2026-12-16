import { describe, expect, it } from "vitest";
import { ALL_THEME_IDS } from "../gameEngine/interfaces/Theme";
import type { ThemeColors } from "../gameEngine/interfaces/Theme";
import { compositeOver, contrastRatio, parseColor } from "../utils/contrast";
import { THEMES } from "./themes";

// Colors the UI renders as small text on page/card surfaces.
const TEXT_TOKENS: (keyof ThemeColors)[] = [
  "text",
  "textMuted",
  "primary",
  "secondary",
  "accent",
  "success",
  "warning",
  "error",
  "energyStat",
  "focusStat",
  "xp",
  "money",
];

// Status colors are also rendered as text on a translucent tint of themselves
// (e.g. `bg-success/15 text-success` chips). Components cap tints at 15%.
const TINTED_TOKENS: (keyof ThemeColors)[] = [
  "primary",
  "secondary",
  "accent",
  "success",
  "warning",
  "error",
  "energyStat",
  "focusStat",
  "xp",
  "money",
];
const TINT_ALPHA = 0.15;

const MIN_TEXT_RATIO = 4.5;

describe.each(ALL_THEME_IDS)("theme %s contrast", (id) => {
  const { colors } = THEMES[id];

  it.each(TEXT_TOKENS)("%s is readable on background", (token) => {
    expect(
      contrastRatio(colors[token], colors.background),
    ).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
  });

  it.each(TEXT_TOKENS)("%s is readable on surface", (token) => {
    expect(
      contrastRatio(colors[token], colors.surface, colors.background),
    ).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
  });

  it.each(TINTED_TOKENS)(
    "%s is readable on its own 15% tint over background and surface",
    (token) => {
      const [r, g, b] = parseColor(colors[token]);
      const tint = `rgba(${r}, ${g}, ${b}, ${TINT_ALPHA})`;
      const background = compositeOver(parseColor(colors.background), [255, 255, 255, 1]);
      const surface = compositeOver(parseColor(colors.surface), background);
      for (const base of [background, surface]) {
        const css = `rgb(${base[0]}, ${base[1]}, ${base[2]})`;
        expect(contrastRatio(colors[token], tint, css)).toBeGreaterThanOrEqual(
          MIN_TEXT_RATIO,
        );
      }
    },
  );

  it("buttonText is readable on button", () => {
    expect(
      contrastRatio(colors.buttonText, colors.button),
    ).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
  });
});

// Notification pills (`notif-solid`: surface tint over background). The variant
// icon colour is a graphic (3:1); its title and chips are text (4.5:1).
const NOTIFICATION_VARIANT_TOKENS: Record<string, keyof ThemeColors> = {
  success: "success",
  info: "accent",
  warning: "warning",
  danger: "error",
  reward: "xp",
};
const CHIP_TOKENS: (keyof ThemeColors)[] = [
  "money",
  "xp",
  "energyStat",
  "focusStat",
  "primary",
];
const MIN_GRAPHIC_RATIO = 3;

function solidSurface(colors: ThemeColors): string {
  const background = compositeOver(parseColor(colors.background), [255, 255, 255, 1]);
  const surface = compositeOver(parseColor(colors.surface), background);
  return `rgb(${surface[0]}, ${surface[1]}, ${surface[2]})`;
}

describe.each(ALL_THEME_IDS)("theme %s notification and reveal contrast", (id) => {
  const { colors } = THEMES[id];

  it("notification title and secondary text are readable on the pill", () => {
    const pill = solidSurface(colors);
    for (const token of ["text", "textMuted"] as const) {
      expect(contrastRatio(colors[token], pill)).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
    }
  });

  it.each(Object.entries(NOTIFICATION_VARIANT_TOKENS))(
    "%s variant icon is visible on the pill",
    (_variant, token) => {
      expect(
        contrastRatio(colors[token], solidSurface(colors)),
      ).toBeGreaterThanOrEqual(MIN_GRAPHIC_RATIO);
    },
  );

  it.each(CHIP_TOKENS)("%s chip text is readable on the chip background", (token) => {
    // Chips sit on `bg-background` inside the pill.
    expect(
      contrastRatio(colors[token], colors.background),
    ).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
  });

  it("notification action link (accent) is readable on the pill", () => {
    expect(
      contrastRatio(colors.accent, solidSurface(colors)),
    ).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
  });

  it("reveal overlay title, details and actions are readable on the modal surface", () => {
    const modal = solidSurface(colors);
    for (const token of ["text", "textMuted", "accent"] as const) {
      expect(contrastRatio(colors[token], modal)).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
    }
  });

  it("reveal icon colours are visible on the modal surface", () => {
    for (const token of ["primary", "accent", "success", "xp"] as const) {
      expect(
        contrastRatio(colors[token], solidSurface(colors)),
      ).toBeGreaterThanOrEqual(MIN_GRAPHIC_RATIO);
    }
  });

  it("reveal primary and secondary action buttons are readable", () => {
    expect(
      contrastRatio(colors.buttonText, colors.button),
    ).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
  });
});
