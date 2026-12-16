# DevLife

DevLife is a developer career roguelite simulation game built with React, TypeScript, and Vite. You start at age 18 with $250, manage weekly **Energy**, **Focus**, skills, and finances, take on jobs and courses, draft **Perks**, play optional **Focused Session** minigames, and work toward a **Career Goal** before the 520-**Week** **Career Horizon**.

## Documentation

- **[Game Design Document](./docs/gdd/README.md)** — Design source of truth for systems, balance targets, UX, and roadmap
- **[Documentation Index](./docs/README.md)** — Full map of GDD, ADRs, glossary, agent docs, and archived docs
- **[Domain Glossary](./GLOSSARY.md)** — Canonical terminology used across code and UI
- **[Development Guide](./docs/DEVELOPMENT_GUIDE.md)** — Setup, scripts, and coding conventions

## Quick Start

```bash
npm install
npm run dev
```

Open the local development server URL shown in your terminal to start playing.

## Scripts

```bash
npm run dev          # Start Vite dev server with HMR
npm test             # Run unit tests once (Vitest)
npm run test:watch   # Run Vitest in watch mode
npm run lint         # Run ESLint checks
npm run build        # TypeScript strict check (tsc -b) + Vite production build
npm run preview      # Preview production build locally
npm run sim          # Run the headless balance simulator (see docs/gdd/07-tech-and-quality.md)
```

## Tech Stack

- **React 19** + **TypeScript 5.8** (strict mode)
- **Vite 7** + **vite-plugin-pwa**
- **TanStack Router** (file-based routes)
- **Zustand 5** (sliced store with versioned persistence)
- **Tailwind CSS 4** (design-system theme tokens)
- **i18next** / **react-i18next** (English & Spanish)
- **Motion**, **lucide-react**, **recharts**
- **Vitest 5** (unit tests & simulator contract tests)
