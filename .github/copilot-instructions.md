# devLife Codebase Instructions

## Project Overview

**devLife** is a career simulation game built with React, TypeScript, and Vite. Players start as an 18-year-old programmer and progress through a dynamic career path, managing stats (mental health, energy) while acquiring skills, languages, and frameworks. The game features a procedural job market driven by player attributes and company characteristics.

## Architecture Patterns

### Core Data Flow

1. **Game State**: Centralized via Zustand (planned in `src/store/useGameStore.ts`)
2. **Game Engine** (`src/gameEngine/`): Procedural generation layers
   - **Templates** → **Generation Functions** → **Game Instances**
   - Example: `JOB_TEMPLATES` (data) → `jobsGeneration.ts` (logic) → `Job` instances

3. **Interfaces** (`src/gameEngine/interfaces/`): Define contracts for all game entities
   - `Player`: Skills, stats, experience tracking
   - `Job`: Career opportunities with dynamic modifiers
   - `Game`: Full game state container
   - `Course`, `Task`, `Item`: Additional gameplay elements (partially implemented)

4. **Data** (`src/data/`): Static templates and configurations
   - `jobs.ts`: JobTemplate array (commented as needing dynamic refactoring)
   - `companies.ts`: Company definitions with stat/salary modifiers

### Key Design Decisions

- **Templates + Modifiers Pattern**: Base stats on templates are modified by company attributes (e.g., `salaryModifier`, `statImpactModifier`) to create varied instances
- **Record<string, number> for Skills**: Player and Job requirements use dynamic objects for languages, frameworks, specializations—allows flexible skill systems without hardcoding
- **Matching Algorithm**: `getBestFitTemplate()` in `jobsGeneration.ts` scores player fit against job requirements; non-matching requirements default to 0 and don't penalize scores

## Development Workflow

### Build & Run

```bash
npm run dev       # Start Vite dev server with HMR
npm run build     # Compile TypeScript + bundle with Vite
npm run lint      # Check code with ESLint (flat config)
npm run preview   # Preview production build locally
```

### Conventions

- **TypeScript Strict Mode**: Project uses TypeScript 5.8 with references to `tsconfig.app.json` and `tsconfig.node.json`
- **ESLint Flat Config**: Uses modern flat config with React hooks + refresh plugins
- **Formatting**: Prettier installed with Tailwind plugin for class sorting
- **Styling**: Tailwind CSS v4 with Vite integration; component utility classes are auto-sorted

### Type Patterns

- Import types explicitly: `import type { Player } from "..."`
- Use `Record<string, number>` for flexible skill tracking
- Optional fields marked with `?:` (e.g., `duration?`, `softSkills?` in templates)

## Critical Integration Points

### Player Skill Matching

**Location**: `src/gameEngine/jobsGeneration.ts:getBestFitTemplate()`

The matching system iterates through job requirements and compares against player skills:

- **Scoring**: Capped at 100 per category (experience, specializations, languages, frameworks)
- **Missing Skills**: If a player lacks a required skill key, it defaults to 0—no crash, no penalty beyond the percentage calculation
- **Normalization**: Score is divided by maxPossibleScore to get a percentage

When adding new skill categories, update both:

1. The scoring logic in `getBestFitTemplate()`
2. The `Player` and `JobTemplate` interfaces to include the new Record key

### Job Instance Generation

**Location**: `src/gameEngine/jobsGeneration.ts:lookForJobs()`

Generates available jobs by:

1. Filtering job templates the player can access
2. Randomly selecting a company
3. Applying company modifiers to base salary and stat impact
4. Adjusting applicant count based on company prestige and job match quality

When modifying job generation logic, ensure company modifiers are applied consistently.

### Template Refactoring TODO

The `JOB_TEMPLATES` array in `src/data/jobs.ts` is a long static array. The comment indicates a need for dynamic generation. When refactoring, consider:

- Extracting career paths into configuration
- Generating base templates programmatically
- Keeping template mutations predictable for testing

## Code Organization

- **`src/data/`**: Static templates (jobs, companies) and configuration constants
- **`src/gameEngine/`**: Game logic, generation functions, and entity contracts
- **`src/store/`**: State management (Zustand—currently a placeholder TODO)
- **`src/utils/`**: Reusable helpers (`roundAuxFunctions`, `getRandomElement`)
- **`src/assets/`**: Images and static resources

## Common Tasks

### Adding a New Skill Category

1. Update `Player` interface: add key to one of the `Record<string, number>` objects
2. Update `JobTemplate` baseRequirements: add the skill key
3. Update `getBestFitTemplate()`: add scoring logic for the new skill
4. Update `Job` interface if the skill applies at runtime

### Modifying Job Stat Impact

- Adjust `baseStatImpact` in `JobTemplate`
- If changing formula (not just values), update `jobsGeneration.ts` where modifiers are applied
- Company `statImpactModifier` multiplies the base impact—verify intent before changing

### Adding a Company Type

- Add entry to `COMPANIES` array in `src/data/companies.ts`
- Ensure all modifiers (salary, statImpact, prestige, etc.) are defined
- The prestige value inversely affects applicant count—high prestige = fewer slots

## Testing & Validation

- Unit tests run via Vitest (`npm test` / `npm run test:watch`)
- Manual testing via `npm run dev` and inspecting player/job state in the console
- ESLint (`npm run lint`) catches type and hook-rule violations during development
- TypeScript compilation (`npm run build`) validates all type safety
- Work, specs, and tickets are tracked in GitHub Issues (`valenvirzi/devLife`); see `AGENTS.md` and `docs/agents/`

## Notes for AI Agents

- Avoid breaking changes to Player, Job, or Game interfaces—they drive the entire system
- When generating game content (tasks, courses, promotions), follow existing arrays in `taskGeneration.ts` and `coursesGeneration.ts` for tone and difficulty patterns
- Keep generated numbers (salaries, skill modifiers) within reasonable ranges for game balance
- Always apply company modifiers when generating Job instances; don't hardcode values
