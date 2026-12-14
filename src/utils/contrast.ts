export type Rgba = [number, number, number, number];

/** Parses `#rgb`, `#rrggbb`, `rgb(...)` and `rgba(...)` into an RGBA tuple (alpha 0-1). */
export function parseColor(input: string): Rgba {
  const value = input.trim().toLowerCase();

  if (value.startsWith("#")) {
    const hex = value.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((c) => c + c)
            .join("")
        : hex;
    if (!/^[0-9a-f]{6}$/.test(full)) {
      throw new Error(`Unsupported hex color: ${input}`);
    }
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
      1,
    ];
  }

  const match = value.match(/^rgba?\(([^)]+)\)$/);
  if (match) {
    const parts = match[1].split(",").map((part) => Number(part.trim()));
    if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
      return [parts[0], parts[1], parts[2], parts[3] ?? 1];
    }
  }

  throw new Error(`Unsupported color: ${input}`);
}

/** Alpha-composites `foreground` over an opaque `background`. */
export function compositeOver(foreground: Rgba, background: Rgba): Rgba {
  const alpha = foreground[3];
  return [
    foreground[0] * alpha + background[0] * (1 - alpha),
    foreground[1] * alpha + background[1] * (1 - alpha),
    foreground[2] * alpha + background[2] * (1 - alpha),
    1,
  ];
}

function channelToLinear(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance([r, g, b]: Rgba): number {
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  );
}

/** WCAG 2.x contrast ratio between two colors (1 to 21). */
export function contrastRatio(
  foreground: string,
  background: string,
  backdrop: string = background,
): number {
  const backdropRgba = compositeOver(parseColor(backdrop), [255, 255, 255, 1]);
  const bg = compositeOver(parseColor(background), backdropRgba);
  const fg = compositeOver(parseColor(foreground), bg);
  const lighter = Math.max(relativeLuminance(fg), relativeLuminance(bg));
  const darker = Math.min(relativeLuminance(fg), relativeLuminance(bg));
  return (lighter + 0.05) / (darker + 0.05);
}
