## Communication

Answer concisely.

## Commands

- `npm test` — Run unit tests once (Vitest)
- `npm run test:watch` — Run Vitest in watch mode
- `npm run build` — TypeScript strict check (`tsc -b`) + Vite production build
- `npm run lint` — ESLint check

## Game design

Read `docs/gdd/README.md` before designing or building any gameplay, UI, feedback or balance change: it is the design source of truth, and each issue links the GDD sections it implements. Orchestrating the launch epic (#15): `docs/gdd/08-roadmap.md`.

## Agent skills

### Issue tracker

Issues, specs, and active work are tracked in GitHub Issues (`valenvirzi/devLife`) via the `gh` CLI (superseding `docs/archive/PROJECT_ROADMAP.md`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (`GLOSSARY.md` and `docs/adr/` at the repo root). See `docs/agents/domain.md`.
