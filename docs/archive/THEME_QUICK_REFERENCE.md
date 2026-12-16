# Theme System Quick Reference

## Color Palette Variables

All themes use these 11 CSS variables:

```css
--color-primary         /* Brand/accent primary color */
--color-secondary       /* Supporting color */
--color-background      /* Page background */
--color-surface         /* Card/component background */
--color-text            /* Primary text */
--color-text-muted      /* Secondary/muted text */
--color-accent          /* Highlight/focus */
--color-success         /* Success/positive indicator */
--color-warning         /* Warning/caution indicator */
--color-error           /* Error/danger indicator */
--color-border          /* Borders and dividers */
```

## Theme Overview

| Theme     | Style                | Default | Unlock Requirement | Primary | Surface |
| --------- | -------------------- | ------- | ------------------ | ------- | ------- |
| Dark      | Modern, Professional | ✓       | -                  | #3b82f6 | #1e293b |
| Light     | Bright, Clean        | ✓       | -                  | #2563eb | #f1f5f9 |
| Dracula   | Vibrant, Dark        | -       | First Job Complete | #8be9fd | #44475a |
| Monokai   | Code Editor, Classic | -       | Reach Level 10     | #66d9ef | #3e3d32 |
| Solarized | Balanced, Warm       | -       | First Promotion    | #268bd2 | #073642 |
| Nord      | Arctic, Cool         | -       | Play 100 Weeks     | #88c0d0 | #3b4252 |

## File Locations

```
src/
├── gameEngine/interfaces/
│   └── Theme.ts              # Theme interface & types
├── data/
│   └── themes.ts             # 6 theme definitions
├── components/
│   ├── ThemeProvider.tsx      # Theme application logic
│   └── ThemeSwitcher.tsx      # UI component for switching
├── store/
│   └── useGameStore.ts        # Theme state & methods
├── index.css                  # CSS variables
├── routes/
│   └── __root.tsx             # ThemeProvider integration
└── examples/
    └── ThemeSystemExamples.tsx # Usage examples

docs/
├── THEME_SYSTEM.md            # Full documentation
└── IMPLEMENTATION_1_4_COMPLETE.md
```

## Store API

```typescript
// Get current theme
const theme = useGameStore((state) => state.theme);

// Get unlocked themes
const unlockedThemes = useGameStore((state) => state.unlockedThemes);

// Change active theme
const setTheme = useGameStore((state) => state.setTheme);
setTheme("dracula");

// Unlock a theme (call on achievement)
const unlockTheme = useGameStore((state) => state.unlockTheme);
unlockTheme("monokai");
```

## Component Usage

### Apply Theme Colors

```tsx
// Using CSS variables
<div
  style={{
    backgroundColor: "var(--color-surface)",
    color: "var(--color-text)",
    borderColor: "var(--color-border)",
  }}
>
  Theme-aware content
</div>;

// Or using inline styles
const colors = THEMES[theme].colors;
<div style={{ backgroundColor: colors.primary }}>Direct color access</div>;
```

### Display Theme Switcher

```tsx
import { ThemeSwitcher } from "../components/ThemeSwitcher";

export function SettingsPage() {
  return <ThemeSwitcher />;
}
```

## CSS Variable Values by Theme

### Dark Theme (Default)

```
--color-primary:      #3b82f6   (blue)
--color-secondary:    #8b5cf6   (violet)
--color-background:   #0f172a   (very dark)
--color-surface:      #1e293b   (dark)
--color-text:         #f1f5f9   (light)
--color-text-muted:   #94a3b8   (gray)
--color-accent:       #06b6d4   (cyan)
--color-success:      #10b981   (green)
--color-warning:      #f59e0b   (amber)
--color-error:        #ef4444   (red)
--color-border:       #334155   (dark gray)
```

### Light Theme

```
--color-primary:      #2563eb   (dark blue)
--color-secondary:    #7c3aed   (dark violet)
--color-background:   #f8fafc   (very light)
--color-surface:      #f1f5f9   (light)
--color-text:         #0f172a   (dark)
--color-text-muted:   #64748b   (gray)
--color-accent:       #0891b2   (dark cyan)
--color-success:      #059669   (dark green)
--color-warning:      #d97706   (dark amber)
--color-error:        #dc2626   (dark red)
--color-border:       #cbd5e1   (light gray)
```

### Dracula, Monokai, Solarized, Nord

See [docs/THEME_SYSTEM.md](./THEME_SYSTEM.md) for complete color tables.

## Common Patterns

### Button with Theme Colors

```tsx
<button
  style={{
    backgroundColor: "var(--color-primary)",
    color: "var(--color-text)",
    border: "1px solid var(--color-border)",
  }}
>
  Themed Button
</button>
```

### Card Component

```tsx
<div
  style={{
    backgroundColor: "var(--color-surface)",
    color: "var(--color-text)",
    borderColor: "var(--color-border)",
    border: "1px solid",
    borderRadius: "8px",
    padding: "16px",
    transition: "all 0.3s ease",
  }}
>
  Theme-aware card
</div>
```

### Status Indicators

```tsx
<div
  style={{
    success: "var(--color-success)", // Green
    warning: "var(--color-warning)", // Amber
    error: "var(--color-error)", // Red
    info: "var(--color-accent)", // Cyan
  }}
>
  Status indicator
</div>
```

## Theme Unlocking Flow

```typescript
// When achievement is earned:
if (playerLevel === 10) {
  const unlockTheme = useGameStore((state) => state.unlockTheme);
  unlockTheme("monokai"); // Now available in ThemeSwitcher
}
```

## Checklist: Using Themes

- [ ] Import `useGameStore` to access current theme
- [ ] Use `var(--color-*)` CSS variables instead of hardcoded hex
- [ ] Add `transition: all 0.3s ease` for smooth theme switching
- [ ] Test all 6 themes for contrast and readability
- [ ] Use `ThemeSwitcher` component in settings
- [ ] Call `unlockTheme()` when achievements are earned
- [ ] Avoid inline colors outside of theme-aware components

---

For detailed documentation, see [THEME_SYSTEM.md](./THEME_SYSTEM.md)
