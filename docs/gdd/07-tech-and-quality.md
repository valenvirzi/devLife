# 07 · Tech & quality

Stack: React 19, Vite 7, TanStack Router (file routes), Zustand 5 (persist), Tailwind 4, i18next, Vitest 5 (Node env), lucide-react, recharts. Approved addition: `motion`.

## Rules every issue follows

1. **Pure engine (ADR-0003).** Game rules live in `src/gameEngine/` as pure functions taking state (+ injectable `rng`). The store is a thin adapter. Every rule change ships with Vitest tests through the public engine entry points.
2. **Feedback through the layer (ADR-0006).** Store actions emit `FeedbackEvent`s; components don't hand-build toast strings.
3. **Tokens, not hardcoded styles (ADR-0004).** Radius, borders, shadows, colours and motion come from theme tokens and shared primitives.
4. **Bilingual.** Every new user-facing string lands in `en` and `es` in the same PR.
5. **No browser dialogs.** In-app modals only.
6. **Persistence:** new persisted fields go into the schema v2 reserved slots (below). A PR that needs a field not reserved there bumps `PERSISTENCE_VERSION` with a migration and tests.
7. **Green gate:** `npm test`, `npm run lint` and `npm run build` pass. UI changes get a manual check at 375 px and 1280 px in at least Dark, Light, Neo-Brutalism and Liquid Glass.
8. **Design first:** if the issue's design is unclear or wrong, update this GDD in the same PR and say so in the PR body.

## Persistence schema v2

One early issue introduces every new persisted field with safe defaults and a v1 → v2 migration, so feature issues can run in any order without fighting over version bumps.

**Meta (cross-run):**
- `settings: { sfxVolume, musicVolume, masterMuted, haptics, reduceMotion, minigamesEnabled, minigameExtendedTime, minigameTapAssist }`
- `onboarding: { completedSteps: string[], dismissedHints: string[], skipped: boolean }`
- `achievements: { unlocked: Record<id, unlockedAtISO>, counters: Record<string, number> }` (lifetime counters such as bugs squashed)
- `unlockedBackgrounds: string[]`, `unlockedModifiers: string[]`, `unlockedMinigameVariants: string[]`
- `minigameBests: Record<string, number>`

**Run:**
- `backgroundId: string`, `activeModifiers: string[]`
- `focusStreak: number`, `minigameStats: { rounds, grades: Record<Grade, number>, bestStreak }`
- `runLog: RunLogEntry[]` (capped)
- `scheduledEvents: { eventId, dueWeek }[]` (event chains)
- `timedUpkeeps: { id, amount, weeksLeft }[]` (Background loans)
- `stats: { decompressCount, consumablesUsed, companiesWorked: string[], … }` (achievement inputs)

`resetCareerRunState` keeps all meta fields. Tests cover v1 → v2, unknown/garbage values and reset preservation.

## Balance simulator

A headless harness that plays whole runs through the pure engine, so balance work is measured instead of guessed.

- Location: `src/sim/` (engine-only imports, no React). Entry script: `npm run sim -- --runs 500 --strategy competent --goal all --seed 1`.
- **Strategies (bots):** `random`, `competent` (searches jobs, applies to the best hire chance, works tasks before deadlines, takes courses toward the goal, decompresses at Focus < 35, buys lifestyle when net cash allows, picks perks by a simple weight), `grinder` (all work, no recovery), `scholar` (courses first). Minigame outcomes are drawn from a configurable grade distribution.
- **Report** (markdown + JSON to `sim-reports/`, gitignored): win/fail rate by goal, weeks-to-win percentiles (p10/p50/p90), fail causes, level-per-week curve, cash curve, first-job Week, grade distribution, perk pick rates, event frequency, achievement unlock rates. `--runs` is the total across strategy × goal groups, split evenly. Until Achievements ship (#4x), the achievement section reports milestone proxies derived from run stats.
- **Contract test:** a small deterministic `sim.contract.test.ts` (e.g. 50 seeded competent runs) asserts the [targets](README.md#targets-the-numbers-that-define-balanced) loosely, so balance regressions fail CI. Tolerances live in one constants file.

## Testing

- Engine: Vitest, Node env, deterministic RNG (existing pattern, 478 tests green as of 2026-12-15).
- Minigame scoring: pure score functions are unit-tested. Components get a manual playtest checklist in the PR.
- **Component tests (optional, new):** if an issue needs DOM tests (notifications stacking, focus trap), add `@testing-library/react` + `jsdom` per file through `// @vitest-environment jsdom`. Keep the default env Node.
- Locale parity test ([`06`](06-ux-screens.md#i18n)). Shop catalog asset test (#12).

## Store composition

`src/store/useGameStore.ts` is the single public hook; it composes focused slices from `src/store/slices/`:

| Slice | Owns |
| --- | --- |
| `runSlice.ts` | Weekly loop, career lifecycle (new career / setup / endless), perk drafts, Decompress, player name |
| `careerSlice.ts` | Job market, applications, Job Tasks, promotions, Conversion Offers |
| `learningSlice.ts` | Course enrollment, Final Project work and rewards |
| `shopSlice.ts` | Buying, reselling and consuming items |
| `metaSlice.ts` | Cross-run meta: language, themes, storage warning |
| `uiSlice.ts` | Ephemeral UI state (`lastWeekRecap`, perk draft modal) |

Rules: components import only `useGameStore`; a new action goes in the slice that owns its state; every transition result is written through `toThemeUnlockPatch(...)` + `notifyThemeUnlocks(...)` (`src/store/slices/shared.ts`) so theme unlocks stay in one place; slice files stay under ~300 lines.

## Tech debt (fold into the issues that touch the area, or the cleanup issue)

| Item | Where |
| --- | --- |
| `data/jobs.ts` generator helpers (TODO) | `data/` |
| `NavItem` reads theme colours inline instead of tokens | `NavBar.tsx` |
| Stale docs (`PROJECT_OVERVIEW`, `GAMEPLAY_MECHANICS`, `TECHNICAL_ARCHITECTURE`, 4 THEME docs, archived `PROJECT_ROADMAP`) disagree with the code | `docs/` |
| `src/routeTree.gen.ts` shows as locally modified (generated file); decide whether it is committed and keep it consistent | root |

## Release

- PWA: manifest, icons, offline service worker (Vite PWA plugin) so it installs on phones. Saves are already local.
- Meta: title, description, OG image, favicon set.
- Pre-launch checklist (owner): remove the tester shortcut, final simulator sign-off, version bump, deploy to Vercel.
