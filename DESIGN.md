---
name: DevLife
description: A tactile, dark-first developer career roguelite designed for one-handed mobile play and unlockable visual themes.
colors:
  cobalt-signal: "#679ef8"
  cobalt-action: "#2563eb"
  violet-focus: "#a78bfa"
  sky-xp: "#38bdf8"
  emerald-money: "#34d399"
  amber-warning: "#fbbf24"
  solar-energy: "#facc15"
  coral-error: "#f87171"
  midnight-canvas: "#0b1120"
  slate-subtle: "#11192b"
  slate-surface: "#162033"
  slate-elevated: "#1b2840"
  slate-border: "#2b3a55"
  slate-track: "#0f172a"
  ice-ink: "#f1f5f9"
  slate-muted: "#94a3b8"
  pure-button-ink: "#f8fafc"
typography:
  display:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.02em"
  micro:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.02em"
rounded:
  button: "8px"
  input: "8px"
  surface: "10px"
  card: "12px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  tap-min: "44px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt-action}"
    textColor: "{colors.pure-button-ink}"
    rounded: "{rounded.button}"
    padding: "10px 16px"
    height: "{spacing.tap-min}"
  button-secondary:
    backgroundColor: "{colors.slate-elevated}"
    textColor: "{colors.ice-ink}"
    rounded: "{rounded.button}"
    padding: "10px 16px"
    height: "{spacing.tap-min}"
  button-success:
    backgroundColor: "{colors.emerald-money}"
    textColor: "{colors.midnight-canvas}"
    rounded: "{rounded.button}"
    padding: "10px 16px"
    height: "{spacing.tap-min}"
  button-danger:
    backgroundColor: "{colors.slate-elevated}"
    textColor: "{colors.coral-error}"
    rounded: "{rounded.button}"
    padding: "10px 16px"
    height: "{spacing.tap-min}"
  card:
    backgroundColor: "{colors.slate-surface}"
    textColor: "{colors.ice-ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  input:
    backgroundColor: "{colors.slate-subtle}"
    textColor: "{colors.ice-ink}"
    rounded: "{rounded.input}"
    padding: "10px 12px"
    height: "{spacing.tap-min}"
  progress-track:
    backgroundColor: "{colors.slate-track}"
    rounded: "{rounded.pill}"
    height: "10px"
---

# Design System: DevLife

## Overview

**Creative North Star: "The Pocket IDE"**

DevLife is built like a crisp, tactile developer tool shrunk for one-handed mobile play. Its default dark-first canvas pairs deep midnight slate surfaces with high-contrast semantic stat colors so every **Week**'s trade-offs—**Energy**, **Focus**, **XP**, and cash—read at a glance in 10–30 second sessions.

Every visual primitive is wired through semantic CSS custom properties (`src/index.css`, ADR-0004) rather than hardcoded utility colors. This allows the entire interface to transform cleanly across ten themes—Default Dark and Light modes, four developer-editor palettes (Monokai, Dracula, CRT Terminal, Synthwave '84), and four structural UI styles (Neo-Brutalism, Neumorphism, Claymorphism, Liquid Glass)—without breaking contrast or layout.

**Key Characteristics:**
- Dark-first semantic token architecture with full Light mode and 8 **Unlockable Themes**
- Mobile-first single-column shell (`max-width: 48rem`) with 44 px minimum tap targets
- Dedicated semantic stat colors (**Energy** yellow, **Focus** violet, **XP** sky, **Money** emerald)
- Tactile press feedback (`--button-hover-transform`, `--button-active-transform`) and theme-aware motion curves
- Reduced-motion safe shimmers and readable non-faded disabled states

## Colors

A dark-first slate foundation anchored by electric cobalt actions and distinct, high-contrast semantic stat hues that remain legible across all ten themes.

### Primary
- **Cobalt Signal** (`#679ef8`, `--color-primary`): Active links, primary highlights, and selected states on dark surfaces.
- **Cobalt Action** (`#2563eb`, `--color-button`): Solid primary action fills (`.ui-button-primary`, `.ui-fab`, `.ui-segmented-thumb`), paired with **Pure Button Ink** (`#f8fafc`).

### Secondary & Semantic Stats
- **Violet Focus** (`#a78bfa`, `--color-secondary`, `--color-focus-stat`): **Focus** meters, burnout resistance indicators, and secondary accents.
- **Sky XP** (`#38bdf8`, `--color-accent`, `--color-xp`): **XP** bars, level-up shimmers, focus rings, and interactive hover borders.
- **Solar Energy** (`#facc15`, `--color-energy-stat`): Weekly **Energy** budget bars and action cost indicators.
- **Emerald Money** (`#34d399`, `--color-success`, `--color-money`): Cash balances, salary gains, and `.ui-button-success` reward claims.
- **Amber Warning** (`#fbbf24`, `--color-warning`): Approaching deadlines, **Burnout** warnings, and `.ui-button-warning` actions.
- **Coral Error** (`#f87171`, `--color-error`): Missed deadlines, **Bankruptcy** alerts, and outlined `.ui-button-danger` actions.

### Neutral
- **Midnight Canvas** (`#0b1120`, `--color-background`): Base page backdrop with a subtle top radial ambient glow.
- **Slate Subtle** (`#11192b`, `--surface-subtle`): Recessed wells (`.ui-surface`, `.ui-input`, `.ui-segmented`, disabled button fills).
- **Slate Surface** (`#162033`, `--color-surface`, `--modal-bg`): Primary cards (`.ui-card`), modals (`.ui-modal`), and notification pills.
- **Slate Elevated** (`#1b2840`, `--surface-elevated`): Secondary and danger button fills that sit one step above cards.
- **Slate Track** (`#0f172a`, `--progress-track-bg`): Inset progress bar tracks (`.ui-progress-track`).
- **Slate Border** (`#2b3a55`, `--color-border`): Structural 1 px borders separating cards, chrome, and inputs.
- **Ice Ink** (`#f1f5f9`, `--color-text`): Primary body and heading text.
- **Slate Muted** (`#94a3b8`, `--color-text-muted`): Secondary metadata, subtitles, and disabled button labels.

### Named Rules
**The Semantic Token Rule.** Every component color must reference a semantic CSS variable (`var(--color-*)`, `var(--surface-*)`)—never raw Tailwind palette classes—so all ten themes stay contrast-safe and visually coherent.

**The Readable Disabled Rule.** Disabled buttons switch to `--surface-subtle` with `--color-text-muted` and `--color-border` instead of lowering `opacity`, preserving text legibility on every theme.

## Typography

**System Sans Stack:** `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (`--theme-font-body`), keeping bundle weight at zero and matching native mobile legibility. Themes like CRT Terminal swap `--theme-font-body` to `ui-monospace` automatically.

### Hierarchy
- **Display** (`700`, `1.5rem`, line-height `1.2`, tracking `-0.02em`): Screen titles, **Career Scorecard** grades, and major modal headers.
- **Headline** (`700`, `1.125rem`, line-height `1.3`, tracking `-0.01em`): Card headers, active **Job Task** titles, and section dividers.
- **Title** (`600`, `1rem`, line-height `1.35`): List item titles, **Course** names, and **Perk** names.
- **Body** (`400`, `0.875rem`, line-height `1.5`): Event descriptions, status readouts, and standard UI copy.
- **Label** (`600`, `0.75rem`, line-height `1.2`, tracking `0.02em`): Stat tags, badges, pill labels, and bottom navigation captions.
- **Micro** (`600`, `0.6875rem` / `11px`, line-height `1.2`, tracking `0.02em`): Dense mobile counter pills, skill tier marks, and compact badge captions.

## Layout

- **Framed Mobile-First Shell (`.app-shell`):** Full-bleed (`100%`) on phones; centered `48rem` (`768px`) framed column on tablet and desktop (`@media (min-width: 768px)`) with subtle side borders and outer depth shadow.
- **Breakpoints:** Custom `xs` at `480px` (`--breakpoint-xs`) plus Tailwind defaults (`sm: 640px`, `md: 768px`).
- **Bottom Clearance:** Document body reserves `pb-28` (`112px`) so sticky bottom navigation (`.ui-nav`) and floating action controls (`.ui-fab`) never obscure scrollable content.
- **Tap Target Floor:** All `.ui-button*` primitives enforce `min-height: 2.75rem` (`44px`) for reliable one-handed phone play.

## Elevation & Depth

Default Dark Mode uses layered dark slate surfaces with soft, low-opacity midnight shadows and subtle backdrop blur (`blur(12px)`) on sticky chrome (`.ui-header`, `.ui-nav`). Structural themes override these same shadow tokens to achieve hard offset ink shadows (Neo-Brutalism), dual extruded shadows (Neumorphism), specular inner depth (Claymorphism), or frosted refraction (Liquid Glass).

**Shadow Vocabulary (Default Dark):**
- **Card (`--shadow-card`):** `0 4px 16px rgba(2, 6, 23, 0.35)` — Primary content cards and toasts.
- **Button (`--shadow-button`):** `0 2px 6px rgba(2, 6, 23, 0.35)` — Resting interactive buttons; compresses to `0 1px 2px rgba(2, 6, 23, 0.45)` on `:active`.
- **Inset (`--shadow-inset`):** `inset 0 2px 4px rgba(2, 6, 23, 0.45)` — Recessed inputs, segmented tracks, and progress tracks.
- **Modal (`--shadow-modal`):** `0 20px 50px rgba(2, 6, 23, 0.65)` — Blocking dialogs and **Perk Draft** overlays.
- **Navigation (`--shadow-nav`):** `0 -4px 20px rgba(2, 6, 23, 0.35)` — Sticky top header and bottom tab bar.
- **FAB (`--shadow-fab`):** `0 6px 20px rgba(37, 99, 235, 0.45)` — Floating **Advance Week** / primary action button.

**The Opaque Notification Rule.** Floating notification pills apply `.notif-solid` (layering `--color-surface` over `--color-background`) so translucent themes like Liquid Glass never let underlying text bleed through urgent alerts.

## Shapes

Default Dark and Light modes use softly rounded developer-tool geometry:
- **Cards & Modals (`--radius-card`):** `12px`
- **Subtle Surfaces & Toasts (`--radius-surface`):** `10px`
- **Buttons & Inputs (`--radius-button`, `--radius-input`):** `8px`
- **Pills & Progress Tracks (`--radius-pill`):** `9999px` (full capsule)
- **Borders:** `1px solid` (`--border-width`) standard, `2px` (`--border-width-strong`) for emphasis. Structural themes override radii and border widths cleanly (e.g., `2px` radius + `3px` ink borders in Neo-Brutalism; `24px` radius in Claymorphism).

## Components

All shared primitives live in `@layer components` in `src/index.css` (ADR-0004).

- **Primary Button (`.ui-button-primary`):** Solid **Cobalt Action** (`--color-button`) fill with **Pure Button Ink** (`--color-button-text`), `8px` radius, `44px` minimum height. Hover lifts (`translateY(-1px)`) with `brightness(1.08)`; active compresses (`scale(0.98)`) with `--shadow-button-active`; disabled shifts to `--surface-subtle` with muted ink and no shadow.
- **Secondary Button (`.ui-button-secondary`):** **Slate Elevated** (`--surface-elevated`) fill with `1px` `--color-border`, `8px` radius, `44px` min height. Hover highlights border to `--color-accent`.
- **Success & Warning Buttons (`.ui-button-success`, `.ui-button-warning`):** Solid `--color-success` or `--color-warning` fill with `--color-background` text for guaranteed contrast across dark and light themes; used for claiming rewards and cautionary actions.
- **Danger Button (`.ui-button-danger`):** Outlined destructive action—`--surface-elevated` fill with `--color-error` text and border, `8px` radius, `44px` min height.
- **Card (`.ui-card`):** Primary content container using `--color-surface`, `1px` `--color-border`, `12px` radius, and `--shadow-card`.
- **Segmented Control (`.ui-segmented` + `.ui-segmented-thumb`):** Recessed `--surface-subtle` track (`--shadow-inset`) with a `--color-button` active thumb (`calc(var(--radius-button) - 4px)`).
- **Input (`.ui-input`):** Recessed `--surface-subtle` field with `--shadow-inset`, `8px` radius, `1px` `--color-border`; `:focus` shifts border to `--color-accent`.
- **Progress Track (`.ui-progress-track`):** Full-pill (`9999px`) inset track (`--progress-track-bg`) housing semantic stat fills (**Energy**, **Focus**, **XP**, task progress).
- **Sticky Chrome (`.ui-header`, `.ui-nav`) & FAB (`.ui-fab`):** Translucent `--chrome-bg` with `blur(12px)` and `--shadow-nav`; `.ui-fab` uses `--color-button` with `--shadow-fab`.
- **Shimmer Badge (`.ui-shimmer`):** Signature attention cue for pending level-up upgrades—a 3.6 s diagonal `--color-xp` light sweep that disables automatically under `prefers-reduced-motion: reduce`.

## Do's and Don'ts

### Do:
- **Do** use semantic CSS variables (`--color-*`, `--surface-*`, `--radius-*`, `--shadow-*`) and `.ui-*` primitives so all ten **Unlockable Themes** work automatically.
- **Do** keep every interactive button at least `44px` (`2.75rem`) tall for comfortable one-handed mobile play.
- **Do** pair semantic stat colors (**Energy** `#facc15`, **Focus** `#a78bfa`, **XP** `#38bdf8`, **Money** `#34d399`) with icons or text labels so status is never color-only.
- **Do** guard decorative animations (`.ui-shimmer`, `.notif-shimmer`) with `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** hardcode raw Tailwind colors (like `bg-slate-800` or `text-blue-500`) on themed surfaces or controls.
- **Don't** fade disabled buttons with `opacity-50`; rely on `.ui-button-*:disabled` to keep contrast readable.
- **Don't** render translucent floating notifications without `.notif-solid`, which prevents background text bleed-through on Liquid Glass.
- **Don't** exceed the `48rem` `.app-shell` column width for core gameplay screens.
