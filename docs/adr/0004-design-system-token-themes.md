# Design-system CSS token layer for unlockable themes

**Unlockable Themes** are a flagship roguelite reward in DevLife and include full UI-style transformations (Neo-Brutalism, Neumorphism, Claymorphism, Liquid Glass) alongside classic developer color palettes. We decided to drive theming through a `data-theme` attribute and semantic design-system CSS tokens (radius, border width, shadows, backdrop blur, and ambient backgrounds) paired with shared semantic surface primitives (`.ui-card`, `.ui-button`, `.ui-surface`), rather than color-only CSS variables or per-component conditional styling.

## Consequences

- UI components must use the shared theme surface/button tokens instead of hardcoding Tailwind border widths, corner radii, or drop shadows that would fight style-transforming themes.
- The existing `ThemeProvider` camelCase-to-kebab-case variable mismatch (`--color-textMuted` vs `--color-text-muted`) is fixed as part of adopting this token contract.
- Adding new themes post-v1.0 requires only a new theme definition and token block without touching component code.
