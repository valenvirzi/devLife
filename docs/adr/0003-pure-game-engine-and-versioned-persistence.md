# Pure game engine boundary and versioned split persistence

Historically, `useGameStore.ts` mixed game-rule calculations, UI confirmations, and unversioned `localStorage` persistence in a single store, making rules hard to test and schema changes prone to breaking existing saves. We decided to keep all simulation rules (weekly ticks, job applications, promotions, **Perk Drafts**, **Random Events**, item buy/sell, and **Career Run** outcomes) as pure, deterministic functions in `src/gameEngine/` with `useGameStore.ts` as a thin state adapter, and to version `localStorage` persistence (`version: 1`) while keeping cross-run meta state (Career History and unlocked themes) isolated from per-run resets.

## Consequences

- Pure engine functions accept explicit state (and injectable RNG where random) so core roguelite balance and edge cases are unit-testable with Vitest without mounting React or Zustand.
- Resetting or ending a **Career Run** clears only active-run state and never wipes unlocked themes or past **Career Scorecards**.
- Browser `confirm()` and `prompt()` calls are forbidden in game flows; confirmations belong in in-app UI modals.
