# Theme System Documentation

## Overview

The devLife theme system provides a complete theming solution using:

- **Zustand Store** for theme state management
- **CSS Variables** for dynamic color switching
- **Theme Definitions** with predefined color palettes
- **ThemeProvider Component** for reactive theme application

---

## Available Themes

### Default Themes (Always Unlocked)

1. **Dark** - Default dark theme with slate colors
2. **Light** - Light mode with bright backgrounds

### Unlockable Themes

3. **Dracula** - Unlock: `first_job_completion`
4. **Monokai** - Unlock: `level_10`
5. **Solarized** - Unlock: `first_promotion`
6. **Nord** - Unlock: `total_weeks_100`

---

## Architecture

### 1. Theme Interface (`src/gameEngine/interfaces/Theme.ts`)

```typescript
interface Theme {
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
  };
  isUnlockable: boolean;
  unlockRequirement?: string; // Achievement ID
}

type ThemeId = "light" | "dark" | "solarized" | "dracula" | "monokai" | "nord";
```

### 2. Theme Definitions (`src/data/themes.ts`)

Exported as `THEMES` record containing all 6 theme definitions with complete color palettes.

### 3. Zustand Store (`src/store/useGameStore.ts`)

**State:**

- `theme: ThemeId` - Current active theme
- `unlockedThemes: ThemeId[]` - Array of unlocked theme IDs

**Methods:**

- `setTheme(themeId: ThemeId)` - Change current theme
- `unlockTheme(themeId: ThemeId)` - Unlock a new theme

### 4. ThemeProvider Component (`src/components/ThemeProvider.tsx`)

Automatically applies theme CSS variables to the DOM whenever the theme changes:

- Sets `--color-*` CSS variables on `:root`
- Adds theme class to `<html>` element
- Includes smooth transition effect

### 5. CSS Variables (`src/index.css`)

All 11 theme colors are exposed as CSS variables:

- `--color-primary`
- `--color-secondary`
- `--color-background`
- `--color-surface`
- `--color-text`
- `--color-text-muted`
- `--color-accent`
- `--color-success`
- `--color-warning`
- `--color-error`
- `--color-border`

Each theme selector (`:root.light`, `:root.dracula`, etc.) overrides these variables.

---

## Usage

### In Components

#### Using Theme Colors via CSS Variables

```css
.my-component {
  background-color: var(--color-surface);
  color: var(--color-text);
  border-color: var(--color-border);
}
```

#### Using Theme Colors via Tailwind (if configured)

```tsx
<div className="bg-[var(--color-surface)] text-[var(--color-text)]">
  Content
</div>
```

#### Accessing Current Theme from Store

```tsx
import { useGameStore } from "../store/useGameStore";

function MyComponent() {
  const theme = useGameStore((state) => state.theme);
  const setTheme = useGameStore((state) => state.setTheme);

  return (
    <button onClick={() => setTheme("light")}>
      Switch to {theme === "light" ? "dark" : "light"}
    </button>
  );
}
```

#### Using the Theme Switcher Component

```tsx
import { ThemeSwitcher } from "../components/ThemeSwitcher";

export function SettingsPage() {
  return (
    <div>
      <ThemeSwitcher />
    </div>
  );
}
```

---

## Adding a New Theme

### Step 1: Add to Theme Type

Update `src/gameEngine/interfaces/Theme.ts`:

```typescript
export type ThemeId =
  | "light"
  | "dark"
  | "solarized"
  | "dracula"
  | "monokai"
  | "nord"
  | "my-new-theme"; // Add here
```

### Step 2: Add Theme Definition

Update `src/data/themes.ts`:

```typescript
export const THEMES: Record<string, Theme> = {
  // ... existing themes ...

  "my-new-theme": {
    id: "my-new-theme",
    name: "My New Theme",
    colors: {
      primary: "#...",
      secondary: "#...",
      background: "#...",
      surface: "#...",
      text: "#...",
      textMuted: "#...",
      accent: "#...",
      success: "#...",
      warning: "#...",
      error: "#...",
      border: "#...",
    },
    isUnlockable: true,
    unlockRequirement: "some_achievement_id",
  },
};
```

### Step 3: Add CSS Variables

Update `src/index.css`:

```css
/* My New Theme overrides */
:root.my-new-theme {
  --color-primary: #...;
  --color-secondary: #...;
  --color-background: #...;
  /* ... all 11 colors ... */
}
```

---

## Unlocking Themes

When a player achieves a milestone, unlock the corresponding theme:

```typescript
import { useGameStore } from "../store/useGameStore";

// When achievement is unlocked
const unlockTheme = useGameStore((state) => state.unlockTheme);
unlockTheme("dracula");
```

Themes are automatically persisted to localStorage via Zustand's persist middleware.

---

## Styling Tips

### Use Semantic Color Names

Instead of hardcoding colors, use the theme variables:

```tsx
// ❌ Bad
<div className="bg-blue-500">Not theme-aware</div>

// ✅ Good
<div style={{ backgroundColor: "var(--color-primary)" }}>
  Theme-aware
</div>
```

### Apply Theme-Aware Transitions

The `ThemeProvider` includes a smooth transition:

```css
body {
  transition:
    background-color 0.3s ease,
    color 0.3s ease;
}
```

Add this to other components for consistent theme switching:

```tsx
<div style={{ transition: "background-color 0.3s ease" }}>Content</div>
```

### Test All Themes

When developing new components:

1. Switch between all 6 themes
2. Verify contrast and readability
3. Check for hardcoded colors that don't respect themes

---

## Implementation Checklist (1.4 Complete ✓)

- [x] **Define theme interface** with all color properties
- [x] **Create 6 theme definitions** (2 default, 4 unlockable)
- [x] **Implement ThemeProvider component**
- [x] **Create CSS variables system** for dynamic switching
- [x] **Add theme methods to Zustand store** (setTheme, unlockTheme)
- [x] **Create ThemeSwitcher component** for UI
- [x] **Integrate into root layout** for automatic theme application
- [x] **Update index.css** with all theme color variables

---

## Next Steps

- Create `/settings` route (Phase 9.1)
- Integrate ThemeSwitcher into settings page
- Add theme unlock logic to achievement system
- Ensure all components use theme colors instead of hardcoded values
