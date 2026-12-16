# DevLife Development Guide

For game design, architecture rules, and balance targets, see the **[Game Design Document](./gdd/README.md)** (especially [`07-tech-and-quality.md`](./gdd/07-tech-and-quality.md)).

## Setup

### Prerequisites

- **Node.js**: Version 18 or higher
- **npm**: Latest stable version

### Local Development

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal (default `http://localhost:5173`).

## Available Scripts

```bash
npm run dev          # Start Vite dev server with HMR
npm test             # Run unit tests once (Vitest, Node environment)
npm run test:watch   # Run Vitest in watch mode
npm run lint         # Run ESLint checks
npm run build        # TypeScript strict check (tsc -b) + Vite production build
npm run preview      # Preview production build locally
npm run sim          # Run the headless balance simulator
```

## Directory Structure

```
src/
├── components/      # Reusable UI components & shared primitives
├── data/            # Static templates and catalogs (jobs, companies, courses, shop, perks, events, themes)
├── gameEngine/      # Pure game rules, state transitions, and entity interfaces
├── i18n/            # English & Spanish localization resources
├── routes/          # TanStack Router file-based routes
├── sim/             # Headless balance simulator (engine-only, no React)
├── store/           # Zustand store (useGameStore.ts) and focused slices (slices/)
├── styles/          # Global styles and design-system theme tokens
└── utils/           # Shared helper utilities
```

## Core Engineering Rules

1. **Pure Engine (ADR-0003)**: Put game rules in `src/gameEngine/` as pure functions with injectable `rng`. Keep store slices thin adapters and cover rule changes with Vitest tests.
2. **Feedback Layer (ADR-0006)**: Emit `FeedbackEvent`s from store actions instead of hand-building toast strings in components.
3. **Theme Tokens (ADR-0004)**: Use theme tokens and shared primitives instead of hardcoded colors, radii, borders, or shadows.
4. **Bilingual Copy**: Add every new user-facing string to both `en` and `es` locales in the same PR.
5. **No Browser Dialogs**: Use in-app modals only.
6. **TypeScript Strict Mode**: Use `import type` for type-only imports and keep `npm run build` clean.
7. **Green Gate**: Ensure `npm test`, `npm run lint`, and `npm run build` all pass before opening or updating a PR.
