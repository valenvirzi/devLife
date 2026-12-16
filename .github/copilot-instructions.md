# devLife Codebase Instructions

## Source of Truth

Read these before designing or changing gameplay, UI, feedback, or balance:

- **[`docs/gdd/README.md`](../docs/gdd/README.md)** — Game Design Document (design source of truth)
- **[`docs/gdd/07-tech-and-quality.md`](../docs/gdd/07-tech-and-quality.md)** — Architecture rules, persistence schema v2, balance simulator, and testing
- **[`GLOSSARY.md`](../GLOSSARY.md)** — Canonical domain vocabulary (use **Focus**, not "mental health"; **Week**, not "turn"; etc.)
- **[`docs/adr/`](../docs/adr/)** — Architecture Decision Records
- **[`AGENTS.md`](../AGENTS.md)** — Commands and agent workflow (`docs/agents/`)

## Project Overview

**DevLife** is a developer career roguelite simulation game built with React 19, TypeScript, and Vite 7. Players start at age 18 and progress through a weekly career run, managing **Energy**, **Focus**, skills, finances, jobs, courses, **Perks**, **Random Events**, and optional **Focused Session** minigames.

## Architecture Patterns

### Pure Engine + Sliced Store

1. **Pure Game Engine (`src/gameEngine/`)** (ADR-0003): All game rules live in pure functions taking state (and injectable `rng` where randomness is used). Every rule change ships with Vitest tests.
2. **Zustand Store (`src/store/useGameStore.ts`)**: Single public hook composing focused slices in `src/store/slices/` (`runSlice`, `careerSlice`, `learningSlice`, `shopSlice`, `metaSlice`, `uiSlice`) with versioned persistence. Components import only `useGameStore`.
3. **Feedback Layer** (ADR-0006): Store actions emit `FeedbackEvent`s; components do not hand-build toast strings.
4. **Theme Tokens** (ADR-0004): Radius, borders, shadows, colors, and motion come from theme tokens and shared primitives rather than hardcoded styles.
5. **Static Data (`src/data/`)**: Templates and catalogs for jobs, companies, courses, shop items, perks, events, achievements, and themes.
6. **Balance Simulator (`src/sim/`)**: Headless harness (engine-only imports, no React) for measuring balance against GDD targets.

## Development Workflow

```bash
npm run dev          # Start Vite dev server with HMR
npm test             # Run unit tests once (Vitest)
npm run test:watch   # Run Vitest in watch mode
npm run lint         # Check code with ESLint (flat config)
npm run build        # TypeScript strict check (tsc -b) + Vite production build
npm run sim          # Run the headless balance simulator
```

## Conventions & Rules

- **TypeScript Strict Mode**: Use `import type` for type-only imports.
- **Bilingual (en + es)**: Every new user-facing string lands in both English and Spanish locales in the same PR.
- **No Browser Dialogs**: Use in-app modals only.
- **Issue Tracking**: Work, specs, and tickets are tracked in GitHub Issues (`valenvirzi/devLife`); see `AGENTS.md` and `docs/agents/`.
- **Green Gate**: `npm test`, `npm run lint`, and `npm run build` must pass with zero errors.
