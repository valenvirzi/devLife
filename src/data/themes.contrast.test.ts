import { describe, expect, it } from "vitest";
import { ALL_THEME_IDS } from "../gameEngine/interfaces/Theme";
import type { ThemeColors } from "../gameEngine/interfaces/Theme";
import { compositeOver, contrastRatio, parseColor } from "../utils/contrast";
import { THEMES } from "./themes";

// Colors the UI renders as small text on page/card surfaces.
const TEXT_TOKENS: (keyof ThemeColors)[] = [
  "text",
  "textMuted",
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
const MIN_LARGE_OR_ICON_RATIO = 3;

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

  it.each(TINTED_TOKENS)("%s is readable on its own 15% tint over surface", (token) => {
    const [r, g, b] = parseColor(colors[token]);
    const tint = `rgba(${r}, ${g}, ${b}, ${TINT_ALPHA})`;
    const surface = compositeOver(
      parseColor(colors.surface),
      compositeOver(parseColor(colors.background), [255, 255, 255, 1]),
    );
    const surfaceCss = `rgb(${surface[0]}, ${surface[1]}, ${surface[2]})`;
    expect(
      contrastRatio(colors[token], tint, surfaceCss),
    ).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
  });

  it("buttonText is readable on button", () => {
    expect(
      contrastRatio(colors.buttonText, colors.button),
    ).toBeGreaterThanOrEqual(MIN_TEXT_RATIO);
  });

  it("primary is distinguishable on background and surface", () => {
    expect(
      contrastRatio(colors.primary, colors.background),
    ).toBeGreaterThanOrEqual(MIN_LARGE_OR_ICON_RATIO);
    expect(
      contrastRatio(colors.primary, colors.surface, colors.background),
    ).toBeGreaterThanOrEqual(MIN_LARGE_OR_ICON_RATIO);
  });
});
